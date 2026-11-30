"use strict"

const fs = require("fs")
const path = require("path")
const constants = require("../config/constants")
const paths = require("../config/paths")
const rulesService = require("./rulesService")
const templatesService = require("./templatesService")
const promptsService = require("./promptsService")

// ---------------------------------------------------------------------------
// scaffoldService — Intent-based scaffold instructions (Create-App flow)
//
// When the user says "create a react app" or "create next app" in an empty
// folder, the AI calls get_scaffold_instructions(projectType). This service
// returns scaffold steps plus the same rules/templates that project type
// would get after detection, so the AI can follow MCP structure from the
// first file.
//
// Supported projectType (intent): "vite-react" | "next"
// Maps to adapter folder: vite-react -> project-types/vite, next -> project-types/next
// ---------------------------------------------------------------------------

const VALID_PROJECT_TYPES = ["vite-react", "next"]

/**
 * Maps intent projectType to the adapter folder name used in project-types/.
 * @param {string} projectType - "vite-react" | "next"
 * @returns {string} - "vite" | "next"
 */
function intentToAdapter(projectType) {
  if (projectType === "vite-react") return "vite"
  if (projectType === "next") return "next"
  return null
}

/**
 * Derives required folder paths from the merged architecture rules for the adapter.
 * Used so the scaffold payload includes an actionable list for "Apply MCP folder structure".
 *
 * @param {string} adapter - "vite" | "next"
 * @returns {string[]} - e.g. ["src/components", "src/pages", ...] for vite; ["app", "public", "components", "lib", ...] for next
 */
function getRequiredFolders(adapter) {
  const workspacePath = null
  const arch = rulesService.getArchitectureRules(adapter, workspacePath)
  const folders = []

  if (adapter === "vite" && arch.src && Array.isArray(arch.src.required)) {
    for (const name of arch.src.required) {
      if (!name.includes(".")) {
        folders.push(`src/${name}`)
      }
    }
  }

  if (adapter === "next") {
    if (arch.projectRoot && Array.isArray(arch.projectRoot.required)) {
      for (const name of arch.projectRoot.required) {
        if (!name.includes(".")) folders.push(name)
      }
    }
    if (arch.projectRoot && Array.isArray(arch.projectRoot.optional)) {
      for (const name of arch.projectRoot.optional) {
        if (!name.includes(".") && name !== ".mcp") folders.push(name)
      }
    }
  }

  return folders.length ? folders : []
}

/**
 * Returns the list of preferred packages from packagePolicies for a fresh MCP stack.
 * Used so the scaffold payload includes an actionable install list.
 *
 * @param {string} adapter - "vite" | "next"
 * @returns {{ dependencies: string[], devDependencies: string[] }}
 */
function getRequiredPackages(adapter) {
  const workspacePath = null
  const policies = rulesService.getPackagePolicies(adapter, workspacePath)
  const categories = policies.categories || {}

  const dependencies = []
  const devDependencies = []

  if (categories.stateManagement?.preferred) {
    dependencies.push("@reduxjs/toolkit")
  }
  if (categories.httpClient?.preferred && String(categories.httpClient.preferred).toLowerCase().includes("axios")) {
    dependencies.push("axios")
  }
  if (categories.css?.preferred === "tailwindcss") {
    devDependencies.push("tailwindcss", "postcss", "autoprefixer")
  }
  if (categories.formManagement?.preferred) {
    dependencies.push("formik")
  }
  if (categories.validation?.preferred) {
    dependencies.push("zod")
  }
  if (categories.dateHandling?.preferred) {
    dependencies.push("date-fns")
  }
  if (categories.notifications?.preferred) {
    dependencies.push("sonner")
  }
  if (categories.icons?.preferred) {
    dependencies.push("lucide-react")
  }
  if (adapter === "vite" && categories.routing?.preferred) {
    dependencies.push("react-router-dom")
  }
  if (categories.testing?.preferred && String(categories.testing.preferred).toLowerCase().includes("vitest")) {
    devDependencies.push("vitest", "@testing-library/react", "@testing-library/jest-dom", "jsdom")
  }

  return { dependencies: [...new Set(dependencies)], devDependencies: [...new Set(devDependencies)] }
}

/**
 * Loads scaffold steps from project-types/<adapter>/scaffold.json.
 * @param {string} adapter - "vite" | "next"
 * @returns {{ steps: Array<{ order: number, title: string, command?: string, description: string }> }}
 */
function loadScaffoldSteps(adapter) {
  const scaffoldPath = path.join(paths.projectTypesDir, adapter, "scaffold.json")
  if (!fs.existsSync(scaffoldPath)) {
    return { steps: [] }
  }
  try {
    const raw = fs.readFileSync(scaffoldPath, "utf-8")
    const data = JSON.parse(raw)
    const steps = Array.isArray(data.steps) ? data.steps : []
    return { steps }
  } catch (err) {
    console.warn(
      `[MCP WARNING] Failed to load scaffold.json for ${adapter}:`,
      err.message,
    )
    return { steps: [] }
  }
}

/**
 * Returns the full scaffold payload for the given intent (projectType).
 * Includes scaffold steps plus rules and templates for that project type,
 * so the AI can scaffold the app then generate code following MCP structure.
 *
 * @param {string} projectType - "vite-react" | "next"
 * @returns {object|null} Payload or null if projectType invalid
 */
function getScaffoldPayload(projectType) {
  const adapter = intentToAdapter(projectType)
  if (!adapter || !VALID_PROJECT_TYPES.includes(projectType)) {
    return null
  }

  const { steps } = loadScaffoldSteps(adapter)
  const workspacePath = null // No workspace yet; no overrides
  const ruleVersions = rulesService.getRuleVersions(adapter, workspacePath)
  const promptMeta = promptsService.getPromptMetadata()
  const filteredTemplates = templatesService.getAllTemplates(adapter)
  const requiredFolders = getRequiredFolders(adapter)
  const requiredPackages = getRequiredPackages(adapter)

  return {
    _meta: {
      version: constants.MCP_VERSION,
      generatedAt: new Date().toISOString(),
      intent: projectType,
      adapter,
    },
    scaffoldSteps: steps,
    requiredFolders,
    requiredPackages,
    project: {
      type: adapter,
      intent: projectType,
      status: "scaffold",
      message:
        "Use these steps to create the app, then follow the rules and templates below for all generated code.",
    },
    rules: {
      versions: ruleVersions,
      authorityLevels: {
        level1:
          "Architecture rules (folder structure, file placement) are absolute. Never override.",
        level2:
          "Package/naming/code rules apply only when the package or rule is listed in MCP. Unknown = follow user freely.",
      },
      architecture: rulesService.getArchitectureRules(adapter, workspacePath),
      packagePolicies: rulesService.getPackagePolicies(
        adapter,
        workspacePath,
      ),
      namingConventions: rulesService.getNamingConventions(
        adapter,
        workspacePath,
      ),
      codeStandards: rulesService.getCodeStandards(adapter, workspacePath),
      conflicts: [], // No workspace yet, no package.json to conflict with
    },
    templates: {
      action:
        "Agents MUST use available templates via GET /templates/:id to scaffold logic.",
      availableCount: filteredTemplates.length,
      list: filteredTemplates,
    },
    systemPrompt: {
      path: promptMeta.path,
      filename: promptMeta.filename,
      sizeBytes: promptMeta.sizeBytes,
      action: "Agents MUST read and follow the instructions in this file.",
    },
  }
}

/**
 * Returns whether the given projectType is supported for scaffold.
 * @param {string} projectType
 * @returns {boolean}
 */
function isSupportedProjectType(projectType) {
  return VALID_PROJECT_TYPES.includes(projectType)
}

module.exports = {
  getScaffoldPayload,
  isSupportedProjectType,
  intentToAdapter,
  VALID_PROJECT_TYPES,
}
