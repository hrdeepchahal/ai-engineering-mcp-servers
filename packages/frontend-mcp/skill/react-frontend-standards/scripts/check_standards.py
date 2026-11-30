#!/usr/bin/env python3
"""
check_standards.py — mechanical checks for the team's React + Vite frontend standards.

Usage:
    python check_standards.py <file-or-dir> [more paths...] [--json]

Scans .ts/.tsx/.js/.jsx/.css/.scss files (and package.json) for violations that can be
detected without a type checker. Exit code 1 if any `error` is found, else 0.
It does NOT judge design quality — re-read references/code-standards.md for that.
"""
from __future__ import annotations

import json
import os
import re
import sys
from dataclasses import dataclass, asdict

CODE_EXT = {".ts", ".tsx", ".js", ".jsx"}
STYLE_EXT = {".css", ".scss"}
SKIP_DIRS = {"node_modules", "dist", "build", ".git", "coverage", ".mcp"}
ALLOWED_SRC_ROOT_FILES = {"main.tsx", "App.tsx", "vite-env.d.ts", "index.css", "App.css"}
BANNED_PACKAGES = {
    "moment": "moment is forbidden — use date-fns",
    "yup": "yup is forbidden — use zod",
    "joi": "joi is forbidden on the frontend — use zod",
    "tslint": "tslint is deprecated — use eslint",
    "react-scripts": "CRA tooling is forbidden in Vite projects",
    "craco": "CRA tooling is forbidden in Vite projects",
    "@craco/craco": "CRA tooling is forbidden in Vite projects",
    "react-app-rewired": "CRA tooling is forbidden in Vite projects",
}


@dataclass
class Finding:
    file: str
    line: int
    severity: str  # error | warning
    rule: str
    message: str


def src_rel(path: str) -> str | None:
    """Return the path relative to the nearest 'src/' segment, or None."""
    norm = path.replace(os.sep, "/")
    idx = norm.rfind("/src/")
    if idx == -1:
        return norm[4:] if norm.startswith("src/") else None
    return norm[idx + 5 :]


def strip_comments(line: str) -> str:
    # Good-enough removal of // comments that aren't inside a URL string.
    return re.sub(r"(?<!:)//.*$", "", line)


LINE_RULES = [
    # (regex, severity, rule, message, applies_to_ext)
    (re.compile(r"(:\s*any\b|<any\b|\bas any\b|\bany\[\]|,\s*any\s*>)"), "error", "no-any",
     "`any` is forbidden — use `unknown` and narrow, or a Zod-inferred type", CODE_EXT),
    (re.compile(r"@ts-ignore"), "error", "no-ts-ignore", "@ts-ignore is forbidden — fix the type error", CODE_EXT),
    (re.compile(r"\bas unknown as\b"), "error", "no-double-cast", "`as unknown as X` double cast is forbidden", CODE_EXT),
    (re.compile(r"\bconsole\.(log|debug|info|warn|error)\("), "error", "no-console",
     "console.* in app code — use the logger util (src/utils/logger.ts) or remove", CODE_EXT),
    (re.compile(r"\bprocess\.env\b"), "error", "no-process-env", "Vite: use import.meta.env.VITE_* via appConfig", CODE_EXT),
    (re.compile(r"""['"`]https?://"""), "error", "no-hardcoded-url",
     "Hardcoded URL — put paths in src/services/apiUrls.ts and base URL in VITE_API_URL", CODE_EXT),
    (re.compile(r"""from\s+['"](moment|yup|joi)['"]|require\(['"](moment|yup|joi)['"]\)"""), "error", "banned-package",
     "Banned package import (moment→date-fns, yup/joi→zod)", CODE_EXT),
    (re.compile(r"builder\.mutation<\s*(unknown|any)\s*,\s*(unknown|any)\s*>"), "error", "untyped-mutation",
     "Untyped RTK mutation — use Zod-inferred types", CODE_EXT),
    (re.compile(r"\.module\.css['\"]"), "error", "no-module-css", "Import of .module.css — use .module.scss or Tailwind", CODE_EXT),
    (re.compile(r"@apply\b"), "error", "no-apply", "@apply is forbidden for component styles", STYLE_EXT),
]

UI_ONLY_RULES = [
    (re.compile(r"(?<![\w.])fetch\(|\baxios\b"), "error", "no-fetch-in-ui",
     "API call inside UI code — move to an RTK Query slice in src/services/"),
    (re.compile(r"\bvalidate\s*:\s*\(|\bvalidate\s*=\s*\{"), "error", "no-inline-validation",
     "Inline form validation — use a Zod schema (toFormikValidationSchema / zodResolver)"),
    (re.compile(r"\bclass\s+\w+\s+extends\s+(React\.)?(Component|PureComponent)\b"), "error", "no-class-components",
     "Class components are forbidden in new code"),
]

EMPTY_CATCH = re.compile(r"catch\s*(\([^)]*\))?\s*\{\s*\}", re.MULTILINE)
EXPORTED_COMPONENT = re.compile(r"^export\s+(default\s+)?function\s+([A-Z]\w*)", re.MULTILINE)


def check_placement(path: str, findings: list[Finding]) -> None:
    rel = src_rel(path)
    if rel is None:
        return
    parts = rel.split("/")
    name = parts[-1]
    base, ext = os.path.splitext(name)

    if len(parts) == 1 and name not in ALLOWED_SRC_ROOT_FILES:
        findings.append(Finding(path, 0, "error", "placement", f"File directly in src/ — move into the proper folder (components/, hooks/, …)"))
    if name == "index.tsx" and len(parts) == 1:
        findings.append(Finding(path, 0, "error", "vite-entry", "Vite entry must be src/main.tsx, not src/index.tsx"))
    if name.endswith(".module.css"):
        findings.append(Finding(path, 0, "error", "no-module-css", "Use .module.scss instead of .module.css"))
    elif ext == ".css" and parts[0] != "styles" and name not in ALLOWED_SRC_ROOT_FILES:
        findings.append(Finding(path, 0, "error", "no-plain-css", "Plain .css outside src/styles — use .scss/.module.scss or Tailwind"))

    top = parts[0]
    if top == "components" and ext == ".tsx" and not name.endswith(".test.tsx"):
        if len(parts) < 3:
            findings.append(Finding(path, 0, "error", "placement", "Component must live in src/components/<Name>/<Name>.tsx"))
        elif base != parts[-2] and not base.startswith(parts[-2]):
            findings.append(Finding(path, 0, "warning", "placement", f"Component file '{name}' doesn't match its folder '{parts[-2]}'"))
        if base and not base[0].isupper():
            findings.append(Finding(path, 0, "error", "naming", "Component files are PascalCase"))
    if top == "pages" and ext == ".tsx" and not name.endswith(".test.tsx"):
        if not name.endswith(".page.tsx"):
            findings.append(Finding(path, 0, "error", "naming", "Page files must be src/pages/<Name>/<Name>.page.tsx"))
        elif len(parts) < 3:
            findings.append(Finding(path, 0, "error", "placement", "Page must live in its own folder: src/pages/<Name>/<Name>.page.tsx"))
    if top == "hooks" and ext in {".ts", ".tsx"} and name != "index.ts" and not base.startswith("use"):
        findings.append(Finding(path, 0, "error", "naming", "Hook files must start with 'use' (e.g. useAuth.ts)"))
    if base.endswith(".schema") and top not in {"types", "components"}:
        findings.append(Finding(path, 0, "error", "placement", "Zod schemas go in src/types/<feature>.schema.ts or co-located with a form component"))
    if name == "apiUrls.ts" and rel != "services/apiUrls.ts":
        findings.append(Finding(path, 0, "error", "placement", "apiUrls.ts must be src/services/apiUrls.ts"))


def check_file(path: str, findings: list[Finding]) -> None:
    ext = os.path.splitext(path)[1]
    check_placement(path, findings)

    if os.path.basename(path) == "package.json":
        try:
            pkg = json.load(open(path, encoding="utf-8"))
        except (OSError, ValueError):
            return
        deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
        for dep, msg in BANNED_PACKAGES.items():
            if dep in deps:
                findings.append(Finding(path, 0, "error", "banned-package", msg))
        if "vite" in deps and "jest" in deps:
            findings.append(Finding(path, 0, "warning", "vitest-over-jest", "Vite project with jest — use vitest"))
        if "@reduxjs/toolkit" in deps and "zustand" in deps:
            findings.append(Finding(path, 0, "error", "mixed-state", "Redux and Zustand mixed in one app"))
        if "@reduxjs/toolkit" in deps and "@tanstack/react-query" in deps:
            findings.append(Finding(path, 0, "error", "mixed-fetching", "RTK Query and React Query mixed in one app"))
        return

    if ext not in CODE_EXT | STYLE_EXT:
        return
    try:
        text = open(path, encoding="utf-8").read()
    except (OSError, UnicodeDecodeError):
        return

    rel = src_rel(path) or ""
    is_logger = path.replace(os.sep, "/").endswith(("utils/logger.ts", "lib/logger.ts"))
    is_test = re.search(r"\.(test|spec)\.[jt]sx?$", path) is not None
    is_ui = rel.startswith(("components/", "pages/")) and ext in {".tsx", ".jsx"}
    is_config = rel.startswith("config/") or os.path.basename(path).startswith(("vite.config", "vitest.config", "tailwind.config"))

    for lineno, raw in enumerate(text.splitlines(), 1):
        line = strip_comments(raw) if ext in CODE_EXT else raw
        for rx, sev, rule, msg, exts in LINE_RULES:
            if ext not in exts:
                continue
            if rule == "no-console" and (is_logger or is_test):
                continue
            if rule == "no-hardcoded-url" and (is_test or is_config):
                continue
            if rule == "no-any" and is_test:
                continue
            if rx.search(line):
                findings.append(Finding(path, lineno, sev, rule, msg))
        if is_ui:
            for rx, sev, rule, msg in UI_ONLY_RULES:
                if rx.search(line):
                    findings.append(Finding(path, lineno, sev, rule, msg))

    if ext in CODE_EXT:
        for m in EMPTY_CATCH.finditer(text):
            findings.append(Finding(path, text[: m.start()].count("\n") + 1, "error", "no-empty-catch",
                                    "Empty catch block — handle or log the error"))
        if is_ui and not is_test:
            comps = {m.group(2) for m in EXPORTED_COMPONENT.finditer(text)}
            if len(comps) > 1:
                findings.append(Finding(path, 0, "error", "one-component-per-file",
                                        f"Multiple exported components in one file: {sorted(comps)}"))


def iter_files(paths: list[str]):
    for p in paths:
        if os.path.isfile(p):
            yield p
        elif os.path.isdir(p):
            for root, dirs, files in os.walk(p):
                dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
                for f in files:
                    yield os.path.join(root, f)


def main(argv: list[str]) -> int:
    as_json = "--json" in argv
    paths = [a for a in argv if a != "--json"]
    if not paths:
        print(__doc__)
        return 2
    findings: list[Finding] = []
    for f in iter_files(paths):
        check_file(f, findings)

    errors = [f for f in findings if f.severity == "error"]
    if as_json:
        print(json.dumps({"errors": len(errors), "warnings": len(findings) - len(errors),
                          "findings": [asdict(f) for f in findings]}, indent=2))
    else:
        if not findings:
            print("✓ No standards violations found.")
        for f in findings:
            loc = f"{f.file}:{f.line}" if f.line else f.file
            print(f"[{f.severity.upper()}] {loc}  ({f.rule}) {f.message}")
        print(f"\n{len(errors)} error(s), {len(findings) - len(errors)} warning(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
