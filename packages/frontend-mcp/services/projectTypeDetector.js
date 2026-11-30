"use strict"

const fs = require("fs")
const path = require("path")
const constants = require("../config/constants")
const packageReader = require("./packageReader")
const logger = require("./logger")

// ---------------------------------------------------------------------------
// projectTypeDetector — Framework Intelligence Engine (Week 4, Day 2)
//
// Responsibilities:
//   - Dynamically load all available detector strategies from `detectors/`
//   - Execute them in weighted order (Highest first)
//   - Determine the active framework for the current workspace
//   - Safely fallback to UNKNOWN if no matching framework is detected
// ---------------------------------------------------------------------------

let registry = []
let currentProjectType = constants.PROJECT_TYPES.UNKNOWN

/**
 * Bootstraps the detector engine.
 * Reads the `services/detectors/` directory, loads all modules, and
 * sorts them by weight (highest to lowest). NextJS (100) will run before React (50).
 */
function init() {
  registry = []
  const detectorsDir = path.join(__dirname, "detectors")

  if (fs.existsSync(detectorsDir)) {
    const files = fs.readdirSync(detectorsDir)

    for (const file of files) {
      if (file.endsWith(".js")) {
        try {
          const detector = require(path.join(detectorsDir, file))
          if (
            detector &&
            detector.id &&
            detector.detect &&
            typeof detector.weight === "number"
          ) {
            registry.push(detector)
          }
        } catch (e) {
          logger.logError({ event: "detector_load_failed", file }, e)
        }
      }
    }
  }

  // Sort descending by weight so the most specific frameworks run first
  registry.sort((a, b) => b.weight - a.weight)

  logger.log({
    event: "detector_engine_initialized",
    detectors: registry.length,
  })
}

/**
 * Analyzes the workspace `package.json` to determine the project type.
 *
 * @param {string} workspacePath - Absolute path to the user's project
 * @returns {string} The detected PROJECT_TYPE constant
 */
function detect(workspacePath) {
  const pkgMeta = packageReader.getPackageIntelligence(workspacePath)

  if (!pkgMeta.isAvailable) {
    currentProjectType = constants.PROJECT_TYPES.UNKNOWN
    return currentProjectType
  }

  for (const detector of registry) {
    if (detector.detect(pkgMeta)) {
      currentProjectType = detector.id
      return currentProjectType
    }
  }

  currentProjectType = constants.PROJECT_TYPES.UNKNOWN
  return currentProjectType
}

/**
 * Accessor for the last detected project type
 */
function getCurrentProjectType() {
  return currentProjectType
}

module.exports = {
  init,
  detect,
  getCurrentProjectType,
}
