"use strict"

const fs = require("fs")
const path = require("path")
const logger = require("./logger")

// ---------------------------------------------------------------------------
// packageReader — Project Intelligence Layer (Week 4, Day 1)
//
// Responsibilities:
//   - Open and safely parse the currently targeted workspace's package.json
//   - Extract specific architectural fields (dependencies, scripts, name)
//   - Gracefully handle situations where no package.json exists or it's malformed
//   - Return a strictly structured object for the framework detection engine
// ---------------------------------------------------------------------------

let cachedPackageData = null

/**
 * Normalizes an object to ensure it is never undefined
 */
function normalizeObject(obj) {
  if (!obj || typeof obj !== "object") {
    return {}
  }
  return obj
}

/**
 * Core function to read and sanitize the package.json payload
 *
 * @param {string} workspacePath - Absolute path to the user's project
 * @returns {object|null} - The validated subset of package.json or null if invalid
 */
function readPackageJson(workspacePath) {
  if (!workspacePath) {
    return null
  }

  const pkgPath = path.join(workspacePath, "package.json")

  if (!fs.existsSync(pkgPath)) {
    return null
  }

  const mtimeMs = fs.statSync(pkgPath).mtimeMs

  // Return cached result if already parsed for this exact path and hasn't changed
  if (
    cachedPackageData &&
    cachedPackageData._sourcePath === workspacePath &&
    cachedPackageData._mtimeMs === mtimeMs
  ) {
    return cachedPackageData
  }

  try {
    const rawData = fs.readFileSync(pkgPath, "utf-8")
    const parsed = JSON.parse(rawData)

    const combinedDeps = normalizeObject(parsed.dependencies)
    const combinedDevDeps = normalizeObject(parsed.devDependencies)

    // Extrapolate monorepo structures by aggregating workspace dependencies
    const workspaceDirs = ["apps", "packages"]
    for (const dirName of workspaceDirs) {
      const wpPath = path.join(workspacePath, dirName)
      if (fs.existsSync(wpPath)) {
        try {
          const children = fs.readdirSync(wpPath, { withFileTypes: true })
          for (const child of children) {
            if (child.isDirectory()) {
              const childPkgPath = path.join(wpPath, child.name, "package.json")
              if (fs.existsSync(childPkgPath)) {
                try {
                  const childParsed = JSON.parse(
                    fs.readFileSync(childPkgPath, "utf-8"),
                  )
                  Object.assign(
                    combinedDeps,
                    normalizeObject(childParsed.dependencies),
                  )
                  Object.assign(
                    combinedDevDeps,
                    normalizeObject(childParsed.devDependencies),
                  )
                } catch (err) {}
              }
            }
          }
        } catch (err) {}
      }
    }

    // Build the sanitized, unified object format for MCP Intelligence
    cachedPackageData = {
      _sourcePath: workspacePath,
      _mtimeMs: mtimeMs,
      name: parsed.name || "unknown-project",
      version: parsed.version || "0.0.0",
      scripts: normalizeObject(parsed.scripts),
      dependencies: combinedDeps,
      devDependencies: combinedDevDeps,
      peerDependencies: normalizeObject(parsed.peerDependencies),
    }

    return cachedPackageData
  } catch (error) {
    logger.logError({ event: "package_json_parse_failed", path: pkgPath }, error)
    return null
  }
}

/**
 * Public accessor returning the fully formed intelligence payload.
 *
 * @param {string} workspacePath
 */
function getPackageIntelligence(workspacePath) {
  const data = readPackageJson(workspacePath)

  if (!data) {
    return {
      isAvailable: false,
      payload: null,
    }
  }

  return {
    isAvailable: true,
    payload: {
      name: data.name,
      scripts: data.scripts,
      dependencies: data.dependencies,
      devDependencies: data.devDependencies,
    },
  }
}

/**
 * Flushes memory cache (useful for testing or hot-reloads)
 */
function flushCache() {
  cachedPackageData = null
}

module.exports = {
  readPackageJson,
  getPackageIntelligence,
  flushCache,
}
