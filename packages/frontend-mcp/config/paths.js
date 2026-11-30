"use strict"

const path = require("path")

// ---------------------------------------------------------------------------
// config/paths.js — Resolved filesystem paths
//
// All absolute paths used anywhere in the MCP server are defined here.
// No service or route should ever call path.resolve() independently —
// they should import from here. This keeps paths consistent and makes
// moving folders a one-file change.
//
// PROJECT_ROOT is resolved relative to this file's location (config/ → ../)
// so this works correctly regardless of the CWD when node is launched.
// ---------------------------------------------------------------------------

const PROJECT_ROOT = path.resolve(__dirname, "../")

const paths = {
  // Project root
  projectRoot: PROJECT_ROOT,

  // Core directories
  rulesDir: path.join(PROJECT_ROOT, "rules"),
  templatesDir: path.join(PROJECT_ROOT, "templates"),
  promptsDir: path.join(PROJECT_ROOT, "prompts"),
  servicesDir: path.join(PROJECT_ROOT, "services"),
  configDir: path.join(PROJECT_ROOT, "config"),
  routesDir: path.join(PROJECT_ROOT, "routes"),
  coreDir: path.join(PROJECT_ROOT, "core"),
  projectTypesDir: path.join(PROJECT_ROOT, "project-types"),

  // Rules files
  architectureRulesFile: path.join(PROJECT_ROOT, "rules", "architecture.json"),
  packagePoliciesFile: path.join(
    PROJECT_ROOT,
    "rules",
    "package-policies.json",
  ),
  namingConventionsFile: path.join(
    PROJECT_ROOT,
    "rules",
    "naming-conventions.json",
  ), // Week 5
  codeStandardsFile: path.join(PROJECT_ROOT, "rules", "code-standards.json"), // Week 5

  // Prompt files
  agentSystemPrompt: path.join(
    PROJECT_ROOT,
    "prompts",
    "AGENT_SYSTEM_PROMPT.md",
  ),

  // Framework adapter roots (Week 4)
  reactAdapterDir: path.join(PROJECT_ROOT, "project-types", "react"),
  viteAdapterDir: path.join(PROJECT_ROOT, "project-types", "vite"),
  nextAdapterDir: path.join(PROJECT_ROOT, "project-types", "next"),

  // Template sub-dirs
  servicesTemplatesDir: path.join(PROJECT_ROOT, "templates", "services"),
  componentsTemplatesDir: path.join(
    PROJECT_ROOT,
    "project-types",
    "react",
    "templates",
    "components",
  ),
  formsTemplatesDir: path.join(
    PROJECT_ROOT,
    "project-types",
    "react",
    "templates",
    "forms",
  ),
  hooksTemplatesDir: path.join(
    PROJECT_ROOT,
    "project-types",
    "react",
    "templates",
    "hooks",
  ),
}

module.exports = paths
