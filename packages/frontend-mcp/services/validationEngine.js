"use strict"

const fs = require("fs")
const path = require("path")

// ---------------------------------------------------------------------------
// validationEngine — Pluggable validation runner (Week 5, Day 1)
//
// Two execution scopes:
//   - Architecture validation (always runs): rules from architecture.json
//   - Package validation (policy-based): rules from package-policies.json vs project deps
//
// Interface: each validator is (workspacePath, context) => { errors: [], warnings: [] }
// Runner aggregates all validators per scope and returns a single result per scope.
// ---------------------------------------------------------------------------

/**
 * @typedef {{ code: string, message: string, severity: 'error'|'warning'|'info' }} ValidationItem
 * @typedef {{ errors: ValidationItem[], warnings: ValidationItem[] }} ValidationResult
 * @typedef {(workspacePath: string|null, context: object) => ValidationResult} ValidatorFn
 */

const architectureValidators = []
const packageValidators = []

/**
 * Register a validator for the architecture scope (always runs).
 *
 * @param {ValidatorFn} fn
 */
function registerArchitectureValidator(fn) {
  if (typeof fn === "function") {
    architectureValidators.push(fn)
  }
}

/**
 * Register a validator for the package scope (policy-based).
 *
 * @param {ValidatorFn} fn
 */
function registerPackageValidator(fn) {
  if (typeof fn === "function") {
    packageValidators.push(fn)
  }
}

/**
 * Run all architecture validators and merge results.
 * This scope always runs (Level 1 — Absolute).
 *
 * @param {string|null} workspacePath
 * @param {object} context — e.g. output of contextPipeline.generate()
 * @returns {ValidationResult}
 */
function runArchitectureValidation(workspacePath, context) {
  const merged = { errors: [], warnings: [] }
  for (const fn of architectureValidators) {
    try {
      const result = fn(workspacePath, context)
      if (result && result.errors) merged.errors.push(...result.errors)
      if (result && result.warnings) merged.warnings.push(...result.warnings)
    } catch (err) {
      merged.errors.push({
        code: "VALIDATOR_ERROR",
        message: `Architecture validator threw: ${err.message}`,
        severity: "error",
      })
    }
  }
  return merged
}

/**
 * Run all package validators and merge results.
 * This scope is policy-based (only applies when package-policies are loaded).
 *
 * @param {string|null} workspacePath
 * @param {object} context
 * @returns {ValidationResult}
 */
function runPackageValidation(workspacePath, context) {
  const merged = { errors: [], warnings: [] }
  for (const fn of packageValidators) {
    try {
      const result = fn(workspacePath, context)
      if (result && result.errors) merged.errors.push(...result.errors)
      if (result && result.warnings) merged.warnings.push(...result.warnings)
    } catch (err) {
      merged.errors.push({
        code: "VALIDATOR_ERROR",
        message: `Package validator threw: ${err.message}`,
        severity: "error",
      })
    }
  }
  return merged
}

/**
 * Run both scopes and return combined result.
 *
 * @param {string|null} workspacePath
 * @param {object} context
 * @returns {{ architecture: ValidationResult, package: ValidationResult }}
 */
function run(workspacePath, context) {
  return {
    architecture: runArchitectureValidation(workspacePath, context),
    package: runPackageValidation(workspacePath, context),
  }
}

// ---------------------------------------------------------------------------
// Built-in validators (minimal for Day 1)
// ---------------------------------------------------------------------------

/** Architecture: ensure context has loaded architecture rules. */
function architectureRulesPresentValidator(workspacePath, context) {
  const errors = []
  const warnings = []
  const arch = context?.rules?.architecture
  if (!arch || typeof arch !== "object") {
    errors.push({
      code: "ARCHITECTURE_RULES_MISSING",
      message: "Context is missing rules.architecture. Architecture validation cannot run.",
      severity: "error",
    })
  } else if (!arch._meta || !arch._meta.version) {
    warnings.push({
      code: "ARCHITECTURE_META_MISSING",
      message: "rules.architecture has no _meta.version. Rule versioning is recommended.",
      severity: "warning",
    })
  }
  return { errors, warnings }
}

/**
 * Architecture: verify folder structure against rules.architecture (Week 5, Day 2).
 * Emits blocking errors (severity: error) for missing required projectRoot or src folders.
 * When workspacePath is null, skips checks (no errors).
 */
function folderStructureValidator(workspacePath, context) {
  const errors = []
  const warnings = []
  if (!workspacePath || typeof workspacePath !== "string") {
    return { errors, warnings }
  }
  const arch = context?.rules?.architecture
  if (!arch?.projectRoot?.required || !arch?.src?.required) {
    return { errors, warnings }
  }
  const projectRootRequired = arch.projectRoot.required
  const srcRequired = arch.src.required
  for (const dir of projectRootRequired) {
    const fullPath = path.join(workspacePath, dir)
    if (!fs.existsSync(fullPath)) {
      errors.push({
        code: "ARCH_REQUIRED_ROOT_MISSING",
        message: `Required project root folder missing: ${dir}. Expected at ${fullPath}.`,
        severity: "error",
      })
    }
  }
  const srcPath = path.join(workspacePath, "src")
  if (fs.existsSync(srcPath)) {
    for (const dir of srcRequired) {
      const fullPath = path.join(srcPath, dir)
      if (!fs.existsSync(fullPath)) {
        errors.push({
          code: "ARCH_REQUIRED_SRC_MISSING",
          message: `Required src/ subfolder missing: src/${dir}. Expected at ${fullPath}.`,
          severity: "error",
        })
      }
    }
  }
  return { errors, warnings }
}

/** Package: ensure context has loaded package policies when present. */
function packagePoliciesPresentValidator(workspacePath, context) {
  const errors = []
  const warnings = []
  const policies = context?.rules?.packagePolicies
  if (!policies || typeof policies !== "object") {
    errors.push({
      code: "PACKAGE_POLICIES_MISSING",
      message: "Context is missing rules.packagePolicies. Package validation cannot run.",
      severity: "error",
    })
  } else if (!policies._meta || !policies._meta.version) {
    warnings.push({
      code: "PACKAGE_POLICIES_META_MISSING",
      message: "rules.packagePolicies has no _meta.version. Rule versioning is recommended.",
      severity: "warning",
    })
  }
  return { errors, warnings }
}

// Register built-in validators
registerArchitectureValidator(architectureRulesPresentValidator)
registerArchitectureValidator(folderStructureValidator)
registerPackageValidator(packagePoliciesPresentValidator)

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  registerArchitectureValidator,
  registerPackageValidator,
  runArchitectureValidation,
  runPackageValidation,
  run,
}
