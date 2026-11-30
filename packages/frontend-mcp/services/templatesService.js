"use strict"

const fs = require("fs")
const path = require("path")
const mcpPaths = require("../config/paths")
const logger = require("./logger")

// In-memory cache of templates
const templatesMap = new Map()
const invalidTemplates = []

/**
 * Validates a loaded JSON template against the SCHEMA requirements
 */
function validateTemplate(templateObj) {
  if (!templateObj.id || typeof templateObj.id !== "string") return false
  if (!templateObj.type || typeof templateObj.type !== "string") return false
  if (!templateObj.metadata || !templateObj.metadata.displayName) return false
  if (!templateObj.output || !templateObj.output.targetPathPattern) return false
  if (!templateObj.template || typeof templateObj.template !== "string")
    return false
  return true
}

/**
 * Scans a directory for JSON template files and loads them into the map.
 */
function scanAndLoadDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) return

  const items = fs.readdirSync(dirPath)
  for (const item of items) {
    const fullPath = path.join(dirPath, item)
    const stat = fs.statSync(fullPath)

    if (stat.isDirectory()) {
      // Recursively scan subdirectories
      scanAndLoadDirectory(fullPath)
    } else if (item.endsWith(".json")) {
      try {
        const fileContent = fs.readFileSync(fullPath, "utf-8")
        const parsed = JSON.parse(fileContent)

        if (validateTemplate(parsed)) {
          templatesMap.set(parsed.id, parsed)
        } else {
          invalidTemplates.push({ path: fullPath, reason: "invalid_schema" })
        }
      } catch (err) {
        invalidTemplates.push({ path: fullPath, reason: err.message })
      }
    }
  }
}

/**
 * Initializes the templates caching layer
 */
function init() {
  templatesMap.clear()
  invalidTemplates.length = 0

  // Load core agnostic templates
  scanAndLoadDirectory(mcpPaths.templatesDir)

  // Dynamically load templates from all project-type adapters
  if (fs.existsSync(mcpPaths.projectTypesDir)) {
    const entries = fs.readdirSync(mcpPaths.projectTypesDir)
    for (const entry of entries) {
      const adapterTemplatesDir = path.join(
        mcpPaths.projectTypesDir,
        entry,
        "templates",
      )
      scanAndLoadDirectory(adapterTemplatesDir)
    }
  }

  logger.log({
    event: "templates_loaded",
    count: templatesMap.size,
    invalidCount: invalidTemplates.length,
  })

  if (invalidTemplates.length > 0) {
    logger.logError({
      event: "templates_invalid",
      count: invalidTemplates.length,
      files: invalidTemplates.map((t) => t.path).join(", "),
    })
  }
}

/**
 * Returns a lightweight list of all available templates.
 * Supports optional ?framework= and ?type= filtering.
 *
 * @param {string|null} frameworkFilter - e.g. "react", "next", "vite" — skips templates with a different framework
 * @param {string|null} typeFilter      - e.g. "component", "hook", "service" — exact match on tpl.type
 */
function getAllTemplates(frameworkFilter = null, typeFilter = null) {
  const result = []
  for (const [id, tpl] of templatesMap.entries()) {
    if (frameworkFilter && tpl.framework && tpl.framework !== frameworkFilter) {
      continue
    }
    if (typeFilter && tpl.type !== typeFilter) {
      continue
    }

    result.push({
      id: tpl.id,
      type: tpl.type,
      framework: tpl.framework,
      displayName: tpl.metadata.displayName,
      description: tpl.metadata.description,
    })
  }
  return result
}

/**
 * Returns the full template payload including the raw code patterns
 * and input requirements.
 */
function getTemplateById(templateId) {
  return templatesMap.get(templateId) || null
}

module.exports = {
  init,
  getAllTemplates,
  getTemplateById,
}
