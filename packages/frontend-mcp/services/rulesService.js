"use strict"

const path = require("path")
const os = require("os")
const paths = require("../config/paths")
const constants = require("../config/constants")

// ---------------------------------------------------------------------------
// rulesService — In-memory rules loader
//
// Merge order (higher = higher priority, wins on conflict):
//   1. Core rules (rules/*.json)
//   2. Framework adapter rules (project-types/<type>/rules/)
//   3. Global/per-user overrides (Week 6: MCP_GLOBAL_OVERRIDES or ~/.mcp/overrides.json)
//   4. Project-level overrides (.mcp/overrides.json in workspace)
//
// Note: Architecture rules (Level 1) can NEVER be overridden at any level.
// ---------------------------------------------------------------------------

// Paths come from config/paths.js — never call path.resolve() directly in services
const RULES_DIR = paths.rulesDir

/**
 * Load a JSON rule file from the rules/ directory.
 * Throws a clear error if the file is missing or contains invalid JSON.
 *
 * @param {string} filename - e.g. "architecture.json"
 * @returns {object} Parsed JSON object
 */
function loadRuleFile(filename) {
  const filePath = path.join(RULES_DIR, filename)
  try {
    // Using require() gives us in-memory caching automatically.
    // For hot-reload support in a later week, swap this to fs.readFileSync + JSON.parse.
    return require(filePath)
  } catch (err) {
    if (err.code === "MODULE_NOT_FOUND") {
      throw new Error(
        `[rulesService] Rule file not found: ${filePath}\n` +
          `Make sure "${filename}" exists in the rules/ directory.`,
      )
    }
    if (err instanceof SyntaxError) {
      throw new Error(
        `[rulesService] Invalid JSON in rule file: ${filePath}\n` +
          `Fix the JSON syntax error: ${err.message}`,
      )
    }
    throw err
  }
}

const fs = require("fs")
const logger = require("./logger")

function isObject(item) {
  return item && typeof item === "object" && !Array.isArray(item)
}

function deepMerge(target, ...sources) {
  if (!sources.length) return target
  const source = sources.shift()

  if (Array.isArray(target) && Array.isArray(source)) {
    // Concatenate arrays and deduplicate based on value (works for primitives, objects need custom logic but this suffices for current JSON structures)
    const combined = target.concat(source)
    const unique = []
    const seen = new Set()
    for (const item of combined) {
      const key = typeof item === "object" ? JSON.stringify(item) : item
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(item)
      }
    }
    target.length = 0 // clear array
    target.push(...unique) // push unique items
    return deepMerge(target, ...sources)
  }

  if (isObject(target) && isObject(source)) {
    for (const key in source) {
      if (Array.isArray(source[key])) {
        if (!target[key]) Object.assign(target, { [key]: [] })
        deepMerge(target[key], source[key])
      } else if (isObject(source[key])) {
        if (!target[key]) Object.assign(target, { [key]: {} })
        deepMerge(target[key], source[key])
      } else {
        Object.assign(target, { [key]: source[key] })
      }
    }
  }
  return deepMerge(target, ...sources)
}

const fileCache = new Map()

/** Resolve path to global/per-user overrides file (Week 6). */
function getGlobalOverridesPath() {
  if (process.env.MCP_GLOBAL_OVERRIDES) {
    return path.resolve(process.env.MCP_GLOBAL_OVERRIDES)
  }
  return path.join(os.homedir(), ".mcp", "overrides.json")
}

/** Load global overrides once per path; uses fileCache. */
function loadGlobalOverrides() {
  const absolutePath = getGlobalOverridesPath()
  return loadJsonSafe(absolutePath)
}

function loadJsonSafe(absolutePath) {
  if (!fs.existsSync(absolutePath)) return null

  const mtimeMs = fs.statSync(absolutePath).mtimeMs

  if (fileCache.has(absolutePath)) {
    const cached = fileCache.get(absolutePath)
    if (cached.mtimeMs === mtimeMs) {
      return cached.data
    }
  }

  try {
    const raw = fs.readFileSync(absolutePath, "utf-8")
    const parsed = JSON.parse(raw)
    fileCache.set(absolutePath, { mtimeMs, data: parsed })
    return parsed
  } catch (e) {
    logger.logError(
      { event: "rule_override_parse_failed", path: absolutePath },
      e,
    )
    return null
  }
}

// ---------------------------------------------------------------------------
// Load all rule files at module load time (in-memory, synchronous).
// Any load error will crash startup intentionally — broken rules = broken MCP.
// ---------------------------------------------------------------------------

const architectureRules = loadRuleFile("architecture.json")
const packagePolicies = loadRuleFile("package-policies.json")
const namingConventions = loadRuleFile("naming-conventions.json")
const codeStandards = loadRuleFile("code-standards.json")
const tailwindStandards = loadRuleFile("tailwind-standards.json")

// ---------------------------------------------------------------------------
// Public internal API
// ---------------------------------------------------------------------------

/**
 * Returns the complete merged rules payload.
 * In Week 4/6, this will merge framework adapter rules and project overrides on top.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {{ architecture: object, packagePolicies: object, namingConventions: object, codeStandards: object }}
 */
function getRules(projectType, workspacePath) {
  return {
    architecture: getArchitectureRules(projectType, workspacePath),
    packagePolicies: getPackagePolicies(projectType, workspacePath),
    namingConventions: getNamingConventions(projectType, workspacePath),
    codeStandards: getCodeStandards(projectType, workspacePath),
    tailwind: getTailwindStandards(projectType, workspacePath),
  }
}

/**
 * Returns only the architecture rules (Level 1 — Absolute).
 * These govern folder structure and file placement.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {object}
 */
function getArchitectureRules(projectType, workspacePath) {
  const merged = deepMerge({}, structuredClone(architectureRules))

  if (projectType && projectType !== constants.PROJECT_TYPES.UNKNOWN) {
    const frameworkPath = path.join(
      paths.projectTypesDir,
      projectType,
      "rules",
      "architecture.json",
    )
    const frameworkRules = loadJsonSafe(frameworkPath)
    if (frameworkRules) deepMerge(merged, frameworkRules)
  }

  // Level 1 rules cannot be overridden at the project level
  return merged
}

/**
 * Returns only the package policies (Level 2 — Policy-based).
 * These govern package conflict modes and preferred libraries.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {object}
 */
function getPackagePolicies(projectType, workspacePath) {
  const merged = deepMerge({}, structuredClone(packagePolicies))

  if (projectType && projectType !== constants.PROJECT_TYPES.UNKNOWN) {
    const frameworkPath = path.join(
      paths.projectTypesDir,
      projectType,
      "rules",
      "package-policies.json",
    )
    const frameworkRules = loadJsonSafe(frameworkPath)
    if (frameworkRules) deepMerge(merged, frameworkRules)
  }

  const globalOverrides = loadGlobalOverrides()
  if (globalOverrides && globalOverrides.packagePolicies) {
    deepMerge(merged, globalOverrides.packagePolicies)
  }

  if (workspacePath) {
    const overridesPath = path.join(workspacePath, ".mcp", "overrides.json")
    const overrides = loadJsonSafe(overridesPath)
    if (overrides && overrides.packagePolicies) {
      deepMerge(merged, overrides.packagePolicies)
    }
  }

  return merged
}

/**
 * Returns the naming conventions.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {object}
 */
function getNamingConventions(projectType, workspacePath) {
  const merged = deepMerge({}, structuredClone(namingConventions))

  if (projectType && projectType !== constants.PROJECT_TYPES.UNKNOWN) {
    const frameworkPath = path.join(
      paths.projectTypesDir,
      projectType,
      "rules",
      "naming-conventions.json",
    )
    const frameworkRules = loadJsonSafe(frameworkPath)
    if (frameworkRules) deepMerge(merged, frameworkRules)
  }

  const globalOverrides = loadGlobalOverrides()
  if (globalOverrides && globalOverrides.namingConventions) {
    deepMerge(merged, globalOverrides.namingConventions)
  }

  if (workspacePath) {
    const overridesPath = path.join(workspacePath, ".mcp", "overrides.json")
    const overrides = loadJsonSafe(overridesPath)
    if (overrides && overrides.namingConventions) {
      deepMerge(merged, overrides.namingConventions)
    }
  }

  return merged
}

/**
 * Returns the code standards.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {object}
 */
function getCodeStandards(projectType, workspacePath) {
  const merged = deepMerge({}, structuredClone(codeStandards))

  if (projectType && projectType !== constants.PROJECT_TYPES.UNKNOWN) {
    const frameworkPath = path.join(
      paths.projectTypesDir,
      projectType,
      "rules",
      "code-standards.json",
    )
    const frameworkRules = loadJsonSafe(frameworkPath)
    if (frameworkRules) deepMerge(merged, frameworkRules)
  }

  const globalOverrides = loadGlobalOverrides()
  if (globalOverrides && globalOverrides.codeStandards) {
    deepMerge(merged, globalOverrides.codeStandards)
  }

  if (workspacePath) {
    const overridesPath = path.join(workspacePath, ".mcp", "overrides.json")
    const overrides = loadJsonSafe(overridesPath)
    if (overrides && overrides.codeStandards) {
      deepMerge(merged, overrides.codeStandards)
    }
  }

  return merged
}

/**
 * Returns the tailwind standards.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {object}
 */
function getTailwindStandards(projectType, workspacePath) {
  const merged = deepMerge({}, structuredClone(tailwindStandards))

  if (projectType && projectType !== constants.PROJECT_TYPES.UNKNOWN) {
    const frameworkPath = path.join(
      paths.projectTypesDir,
      projectType,
      "rules",
      "tailwind-standards.json",
    )
    const frameworkRules = loadJsonSafe(frameworkPath)
    if (frameworkRules) deepMerge(merged, frameworkRules)
  }

  const globalOverrides = loadGlobalOverrides()
  if (globalOverrides && globalOverrides.tailwind) {
    deepMerge(merged, globalOverrides.tailwind)
  }

  if (workspacePath) {
    const overridesPath = path.join(workspacePath, ".mcp", "overrides.json")
    const overrides = loadJsonSafe(overridesPath)
    if (overrides && overrides.tailwind) {
      deepMerge(merged, overrides.tailwind)
    }
  }

  return merged
}

/**
 * Returns the conflict mode for a specific package category.
 * If the category is not listed → returns null (= follow user freely).
 *
 * @param {string} category - e.g. "stateManagement", "css", "httpClient"
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {{ conflictMode: string, preferred: string, askMessage?: string } | null}
 */
function getConflictModeForCategory(category, projectType, workspacePath) {
  const policies = getPackagePolicies(projectType, workspacePath)
  const categories = policies.categories || {}
  if (!categories[category]) {
    // Unknown category → unknown package rule: follow user freely
    return null
  }
  const { conflictMode, preferred, askMessage, notes } = categories[category]
  return { conflictMode, preferred, askMessage, notes }
}

/**
 * Returns the loaded version numbers for rule files.
 * Useful for startup logging and context payloads.
 *
 * @param {string} projectType
 * @param {string} workspacePath
 * @returns {{ architectureVersion: string, packagePoliciesVersion: string, namingConventionsVersion: string, codeStandardsVersion: string }}
 */
function getRuleVersions(projectType, workspacePath) {
  const arch = getArchitectureRules(projectType, workspacePath)
  const pkgPol = getPackagePolicies(projectType, workspacePath)
  const namingConv = getNamingConventions(projectType, workspacePath)
  const codeStds = getCodeStandards(projectType, workspacePath)
  const tailwindStds = getTailwindStandards(projectType, workspacePath)

  return {
    architectureVersion: arch._meta?.version ?? "unknown",
    packagePoliciesVersion: pkgPol._meta?.version ?? "unknown",
    namingConventionsVersion: namingConv._meta?.version ?? "unknown",
    codeStandardsVersion: codeStds._meta?.version ?? "unknown",
    tailwindVersion: tailwindStds._meta?.version ?? "unknown",
  }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  getRules,
  getArchitectureRules,
  getPackagePolicies,
  getNamingConventions,
  getCodeStandards,
  getTailwindStandards,
  getConflictModeForCategory,
  getRuleVersions,
}
