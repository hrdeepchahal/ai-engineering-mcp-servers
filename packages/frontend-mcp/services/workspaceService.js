"use strict"

const fs = require("fs")
const path = require("path")
const logger = require("./logger")

// ---------------------------------------------------------------------------
// workspaceService — Workspace Awareness Logic (Week 2, Day 2)
//
// Responsibilities:
//   - Keep track of the target project workspace path
//   - Read basic metadata (folder name, existence of package.json)
//   - Serve this metadata into the `/auto-context` pipeline
// ---------------------------------------------------------------------------

let currentWorkspace = null
let workspaceMeta = {
  isConfigured: false,
  path: null,
  name: null,
  hasPackageJson: false,
}

/**
 * Initializes the workspace service with a target path.
 * Checks if the target path is valid and reads basic metadata.
 *
 * @param {string|null} workspacePath
 */
function init(workspacePath) {
  if (!workspacePath) {
    logger.log({
      event: "workspace_not_configured",
      hint: "Run with --workspace=/path or WORKSPACE_PATH=/path",
    })
    return
  }

  const absolutePath = path.resolve(workspacePath)

  if (!fs.existsSync(absolutePath)) {
    logger.logError({ event: "workspace_not_found", path: absolutePath })
    return
  }

  const stat = fs.statSync(absolutePath)
  if (!stat.isDirectory()) {
    logger.logError({ event: "workspace_not_directory", path: absolutePath })
    return
  }

  // Set core metadata
  currentWorkspace = absolutePath
  workspaceMeta.isConfigured = true
  workspaceMeta.path = absolutePath
  workspaceMeta.name = path.basename(absolutePath)

  // Basic check for package.json
  const pkgPath = path.join(absolutePath, "package.json")
  if (fs.existsSync(pkgPath)) {
    workspaceMeta.hasPackageJson = true
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"))
      if (pkg.name) {
        workspaceMeta.name = pkg.name // Use project name from package.json if available
      }
    } catch (e) {
      logger.logError({ event: "workspace_pkg_parse_failed", path: absolutePath }, e)
    }
  }

  logger.log({
    event: "workspace_linked",
    name: workspaceMeta.name,
    path: absolutePath,
  })
}

/**
 * Returns the current workspace metadata.
 *
 * @returns {object}
 */
function getWorkspaceMeta() {
  return workspaceMeta
}

module.exports = {
  init,
  getWorkspaceMeta,
}
