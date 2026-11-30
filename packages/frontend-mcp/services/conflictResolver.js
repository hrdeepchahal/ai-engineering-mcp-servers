"use strict"

const rulesService = require("./rulesService")
const packageReader = require("./packageReader")

// ---------------------------------------------------------------------------
// conflictResolver — Applies package-policies conflict modes (Week 5, Day 3)
//
// All 4 modes: strict (block), warn (notify), adaptive (follow project), ask (pause for user).
// Unknown package rule: if category is not in package-policies, return followUserFreely (silent).
// ---------------------------------------------------------------------------

/**
 * Normalize package name for comparison (strip scope, lowercase).
 *
 * @param {string} name
 * @returns {string}
 */
function normalizePackageName(name) {
  if (!name || typeof name !== "string") return ""
  return name.replace(/^@[^/]+\//, "").toLowerCase()
}

/**
 * Check if detected package is in the category's forbidden list.
 *
 * @param {string} detected - e.g. "moment"
 * @param {Array<{ package: string }>} forbidden
 * @returns {{ blockMessage: string } | null}
 */
function getForbiddenMatch(detected, forbidden) {
  if (!Array.isArray(forbidden)) return null
  const norm = normalizePackageName(detected)
  for (const entry of forbidden) {
    const entryPkg = (entry.package || "").toLowerCase()
    if (entryPkg === norm || entry.package === detected) {
      return { blockMessage: entry.blockMessage || "This package is forbidden by MCP policy." }
    }
    if (entryPkg && norm.includes(entryPkg)) {
      return { blockMessage: entry.blockMessage || "This package is forbidden by MCP policy." }
    }
  }
  return null
}

/**
 * Resolve a package conflict for a category. Implements all 4 modes + unknown package rule.
 *
 * @param {string} category - e.g. "stateManagement", "css"
 * @param {string} detectedPackage - package name detected in project (e.g. "zustand", "moment")
 * @param {string} [projectType]
 * @param {string|null} [workspacePath]
 * @returns {{
 *   action: 'block'|'warn'|'adaptive'|'ask'|'followUserFreely'|'ok'
 *   conflictMode?: string
 *   preferred?: string
 *   detected?: string
 *   askMessage?: string
 *   blockMessage?: string
 * }}
 */
function resolve(category, detectedPackage, projectType, workspacePath) {
  const policy = rulesService.getConflictModeForCategory(
    category,
    projectType,
    workspacePath,
  )
  if (!policy) {
    return { action: "followUserFreely" }
  }

  const policies = rulesService.getPackagePolicies(projectType, workspacePath)
  const categories = policies.categories || {}
  const entry = categories[category]
  if (!entry) {
    return { action: "followUserFreely" }
  }

  const preferred = entry.preferred || ""
  const forbidden = entry.forbidden || []
  const forbiddenMatch = getForbiddenMatch(detectedPackage, forbidden)
  if (forbiddenMatch) {
    return {
      action: "block",
      conflictMode: "strict",
      preferred,
      detected: detectedPackage,
      blockMessage: forbiddenMatch.blockMessage,
    }
  }

  const normDetected = normalizePackageName(detectedPackage)
  const normPreferred = normalizePackageName(preferred)
  if (normDetected === normPreferred) {
    return { action: "ok", conflictMode: entry.conflictMode, preferred, detected: detectedPackage }
  }
  const alternatives = (entry.alternatives || []).map((a) => normalizePackageName(String(a)))
  if (alternatives.includes(normDetected)) {
    return {
      action: "adaptive",
      conflictMode: "adaptive",
      preferred,
      detected: detectedPackage,
    }
  }

  switch (entry.conflictMode) {
    case "strict":
      return {
        action: "block",
        conflictMode: "strict",
        preferred,
        detected: detectedPackage,
        blockMessage:
          entry.notes ||
          `MCP standard for ${category} is ${preferred}. Using ${detectedPackage} is not allowed.`,
      }
    case "warn":
      return {
        action: "warn",
        conflictMode: "warn",
        preferred,
        detected: detectedPackage,
      }
    case "adaptive":
      return {
        action: "adaptive",
        conflictMode: "adaptive",
        preferred,
        detected: detectedPackage,
      }
    case "ask":
      return {
        action: "ask",
        conflictMode: "ask",
        preferred,
        detected: detectedPackage,
        askMessage: entry.askMessage || `Your project uses ${detectedPackage}. MCP standard is ${preferred}. Use preferred? (yes / no)`,
      }
    default:
      return {
        action: "adaptive",
        conflictMode: entry.conflictMode || "adaptive",
        preferred,
        detected: detectedPackage,
      }
  }
}

/**
 * Check if a category is known (listed in package-policies). Unknown = follow user freely.
 *
 * @param {string} category
 * @param {string} [projectType]
 * @param {string|null} [workspacePath]
 * @returns {boolean}
 */
function isCategoryKnown(category, projectType, workspacePath) {
  return rulesService.getConflictModeForCategory(category, projectType, workspacePath) !== null
}

/**
 * Extract first package-like token from preferred string (e.g. "axios (REST)" -> "axios").
 *
 * @param {string} preferred
 * @returns {string}
 */
function preferredToPackageName(preferred) {
  if (!preferred || typeof preferred !== "string") return ""
  const first = preferred.split(/\s*[(\/]|\s+/)[0].trim()
  return first || preferred.trim()
}

/**
 * Get list of package names that, if present in deps, indicate this category.
 *
 * @param {object} entry - category entry from package-policies
 * @returns {string[]}
 */
function getDetectablePackages(entry) {
  const names = new Set()
  const preferred = preferredToPackageName(entry.preferred)
  if (preferred) names.add(preferred)
  const alternatives = entry.alternatives || []
  for (const a of alternatives) {
    const t = typeof a === "string" ? a.trim() : String(a).trim()
    if (t) names.add(t)
  }
  const forbidden = entry.forbidden || []
  for (const f of forbidden) {
    const pkg = (f.package || "").trim()
    if (pkg) {
      names.add(pkg)
      if (pkg.includes("+")) {
        pkg.split("+").forEach((s) => s.trim() && names.add(s.trim()))
      }
    }
  }
  return Array.from(names)
}

/**
 * Compute conflicts for a workspace: compare package.json to package-policies.
 * Returns array of conflict entries for GET /auto-context. Unknown packages are omitted (silent).
 *
 * @param {string|null} workspacePath
 * @param {string} projectType
 * @returns {Array<{ category: string, detected: string, preferred: string, conflictMode: string, askMessage?: string, askRequired?: boolean, blockMessage?: string, severity?: string }>}
 */
function getConflicts(workspacePath, projectType) {
  const conflicts = []
  if (!workspacePath) return conflicts
  const intel = packageReader.getPackageIntelligence(workspacePath)
  if (!intel.isAvailable || !intel.payload) return conflicts
  const deps = {
    ...(intel.payload.dependencies || {}),
    ...(intel.payload.devDependencies || {}),
  }
  const policies = rulesService.getPackagePolicies(projectType, workspacePath)
  const categories = policies.categories || {}
  for (const category of Object.keys(categories)) {
    const entry = categories[category]
    const detectable = getDetectablePackages(entry)
    let detected = null
    for (const pkg of detectable) {
      if (Object.prototype.hasOwnProperty.call(deps, pkg)) {
        detected = pkg
        break
      }
    }
    if (!detected) continue
    const resolution = resolve(category, detected, projectType, workspacePath)
    if (resolution.action === "ok" || resolution.action === "followUserFreely") continue
    const item = {
      category,
      detected: resolution.detected || detected,
      preferred: resolution.preferred || "",
      conflictMode: resolution.conflictMode || "adaptive",
      severity: resolution.action === "block" ? "error" : resolution.action === "warn" ? "warning" : "info",
    }
    if (resolution.askMessage) {
      item.askMessage = resolution.askMessage
      item.askRequired = true
    }
    if (resolution.blockMessage) item.blockMessage = resolution.blockMessage
    conflicts.push(item)
  }
  return conflicts
}

module.exports = {
  resolve,
  isCategoryKnown,
  getForbiddenMatch,
  normalizePackageName,
  getConflicts,
  preferredToPackageName,
  getDetectablePackages,
}
