const c = require("./config/constants")
console.log(
  "TEST 1 constants ✅ PORT:",
  c.PORT,
  "| v:",
  c.MCP_VERSION,
  "| name:",
  c.MCP_NAME,
)
const p = require("./config/paths")
console.log("TEST 2 paths ✅ rulesDir:", p.rulesDir)
const m = require("./config/mcpPrinciples")
console.log(
  "TEST 3 principles ✅ authorityLevels:",
  Object.keys(m.authorityLevels),
)
const rs = require("./services/rulesService")
const v = rs.getRuleVersions()
console.log("TEST 4 rulesService ✅ arch v" + v.architectureVersion)
const ps = require("./services/promptsService")
const pm = ps.getPromptMetadata()
console.log(
  "TEST 5 promptsService ✅ file:",
  pm.filename,
  "| size:",
  pm.sizeBytes,
  "bytes",
)
const ts = require("./services/templatesService")
ts.init()
const tplCount = ts.getAllTemplates().length
console.log("TEST 6 templatesService ✅ loaded templates:", tplCount)

// Day 4 Unit Tests for templatesService
const templates = ts.getAllTemplates()
if (templates.length > 0) {
  const firstId = templates[0].id
  const fullTemplate = ts.getTemplateById(firstId)
  if (fullTemplate && fullTemplate.id === firstId && fullTemplate.template) {
    console.log(
      `TEST 7 getTemplateById ✅ successfully fetched '${firstId}' payload`,
    )
  } else {
    console.error(
      `TEST 7 getTemplateById ❌ failed to fetch '${firstId}' payload`,
    )
    process.exit(1)
  }
}

// Edge case: template not found
const missingTemplate = ts.getTemplateById("this-id-does-not-exist")
if (missingTemplate === null) {
  console.log(
    "TEST 8 missing template ✅ correctly returned null for invalid ID",
  )
} else {
  console.error("TEST 8 missing template ❌ failed to return null")
  process.exit(1)
}

// We need to initialize the detector before the pipeline generates context
const ptd = require("./services/projectTypeDetector")
ptd.init()

// Day 5 Unit Test for contextPipeline
const cp = require("./core/contextPipeline")
const ctx = cp.generate()
// We expect templates count to match the current filtered projectType payload
const expectedTplCount = ts.getAllTemplates(ptd.getCurrentProjectType()).length

if (
  ctx.templates &&
  ctx.templates.availableCount === expectedTplCount &&
  Array.isArray(ctx.templates.list)
) {
  console.log(
    "TEST 9 contextPipeline ✅ templates successfully injected into auto-context",
  )
} else {
  console.error("TEST 9 contextPipeline ❌ templates missing from auto-context")
  process.exit(1)
}

// Week 4, Day 1 Unit Test
const pr = require("./services/packageReader")
const mockPath = __dirname // Test by reading our own package.json
const pkgMeta = pr.getPackageIntelligence(mockPath)

if (pkgMeta.isAvailable && pkgMeta.payload && pkgMeta.payload.dependencies) {
  console.log(
    "TEST 10 packageReader ✅ correctly parsed package.json dependencies",
  )
} else {
  console.error("TEST 10 packageReader ❌ failed to parse package.json")
  process.exit(1)
}

const emptyMeta = pr.getPackageIntelligence("/tmp/fake-dir-that-does-not-exist")
if (!emptyMeta.isAvailable && emptyMeta.payload === null) {
  console.log(
    "TEST 11 packageReader ✅ gracefully handled missing package.json",
  )
} else {
  console.error("TEST 11 packageReader ❌ crashed or failed to fail safely")
  process.exit(1)
}

// Week 4, Day 2 Unit Test (Framework Detection Engine)
// We test against our own directory. Since frontend_mcp does not have 'react' in its package.json,
// it should safely fallback to UNKNOWN.
const fakeProjectResult = ptd.detect(__dirname)
if (fakeProjectResult === c.PROJECT_TYPES.UNKNOWN) {
  console.log(
    "TEST 12 projectTypeDetector ✅ smoothly fell back to 'unknown' for non-react project",
  )
} else {
  console.error("TEST 12 projectTypeDetector ❌ failed fallback handling")
  process.exit(1)
}

// Week 5, Day 1 — Validation engine (architecture + package scopes)
const validationEngine = require("./services/validationEngine")
const validationResult = validationEngine.run(null, ctx)
const archOk =
  validationResult.architecture.errors.length === 0 &&
  Array.isArray(validationResult.architecture.warnings)
const pkgOk =
  validationResult.package.errors.length === 0 &&
  Array.isArray(validationResult.package.warnings)
if (archOk && pkgOk) {
  console.log(
    "TEST 13 validationEngine ✅ architecture and package scopes ran without errors",
  )
} else {
  console.error(
    "TEST 13 validationEngine ❌",
    validationResult.architecture.errors,
    validationResult.package.errors,
  )
  process.exit(1)
}

// Week 5, Day 2 — Folder structure validator emits blocking errors when required dirs missing
const fs = require("fs")
const path = require("path")
const tmpDir = require("os").tmpdir()
const invalidWorkspace = path.join(tmpDir, "mcp-test-no-src-no-public")
if (!fs.existsSync(invalidWorkspace)) {
  fs.mkdirSync(invalidWorkspace, { recursive: true })
}
const resultWithBadWorkspace = validationEngine.run(invalidWorkspace, ctx)
const hasArchError =
  resultWithBadWorkspace.architecture.errors.length > 0 &&
  resultWithBadWorkspace.architecture.errors.some(
    (e) => e.severity === "error" && (e.code === "ARCH_REQUIRED_ROOT_MISSING" || e.code === "ARCH_REQUIRED_SRC_MISSING"),
  )
if (hasArchError) {
  console.log(
    "TEST 14 architecture folder validator ✅ emitted blocking errors for missing required folders",
  )
} else {
  console.error(
    "TEST 14 architecture folder validator ❌ expected at least one ARCH_* error for workspace without src/public",
    resultWithBadWorkspace.architecture.errors,
  )
  process.exit(1)
}

// Week 5, Day 3 — conflictResolver: 4 modes + unknown package (follow user freely)
const conflictResolver = require("./services/conflictResolver")
const unknownRes = conflictResolver.resolve("someUnknownCategory", "some-lib", null, null)
if (unknownRes.action === "followUserFreely") {
  console.log(
    "TEST 15 conflictResolver ✅ unknown category returns followUserFreely (silent pass-through)",
  )
} else {
  console.error("TEST 15 conflictResolver ❌ unknown category should be followUserFreely", unknownRes)
  process.exit(1)
}
const momentRes = conflictResolver.resolve("dateHandling", "moment", null, null)
if (momentRes.action === "block" && momentRes.blockMessage) {
  console.log(
    "TEST 16 conflictResolver ✅ forbidden package (moment) returns block with blockMessage",
  )
} else {
  console.error("TEST 16 conflictResolver ❌ moment in dateHandling should block", momentRes)
  process.exit(1)
}
const askRes = conflictResolver.resolve("css", "sass", null, null)
if (askRes.action === "ask" && askRes.askMessage) {
  console.log("TEST 17 conflictResolver ✅ ask mode returns ask with askMessage")
} else {
  console.error("TEST 17 conflictResolver ❌ css vs sass should be ask mode", askRes)
  process.exit(1)
}

// Week 5, Day 4 — naming-conventions and code-standards load and have required shape
const namingConv = require("./rules/naming-conventions.json")
const codeStds = require("./rules/code-standards.json")
const namingOk =
  namingConv._meta?.version &&
  namingConv.files &&
  namingConv.components &&
  namingConv.functions &&
  namingConv.types &&
  namingConv.constants &&
  namingConv.css
const codeStdsOk =
  codeStds._meta?.version &&
  codeStds.typescript?.strictMode &&
  codeStds.typescript?.requiredTsconfigOptions &&
  codeStds.components &&
  codeStds.imports &&
  codeStds.errorHandling &&
  codeStds.comments &&
  codeStds.dataFetching &&
  codeStds.forbiddenPatterns
if (namingOk && codeStdsOk) {
  console.log(
    "TEST 18 Week 5 Day 4 ✅ naming-conventions.json and code-standards.json load with required sections",
  )
} else {
  console.error("TEST 18 Week 5 Day 4 ❌ missing sections", { namingOk, codeStdsOk })
  process.exit(1)
}

// Week 5, Day 5 — auto-context includes conflicts array and authorityLevels
const ctxDay5 = cp.generate()
if (
  Array.isArray(ctxDay5.rules?.conflicts) &&
  ctxDay5.rules?.authorityLevels?.level1 &&
  ctxDay5.rules?.authorityLevels?.level2
) {
  console.log(
    "TEST 19 Week 5 Day 5 ✅ auto-context has rules.conflicts (array) and rules.authorityLevels",
  )
} else {
  console.error("TEST 19 Week 5 Day 5 ❌ missing rules.conflicts or authorityLevels", ctxDay5.rules)
  process.exit(1)
}

// Week 5, Day 5 — GET /rules payload shape (via rulesService.getRules)
const projectType = ptd.getCurrentProjectType()
const workspacePath = require("./services/workspaceService").getWorkspaceMeta().path || null
const fullRules = rs.getRules(projectType, workspacePath)
const rulesShapeOk =
  fullRules &&
  fullRules.architecture &&
  fullRules.packagePolicies &&
  fullRules.namingConventions &&
  fullRules.codeStandards
if (rulesShapeOk) {
  console.log("TEST 20 Week 5 Day 5 ✅ rulesService.getRules returns all 4 rule blocks (GET /rules payload)")
} else {
  console.error("TEST 20 Week 5 Day 5 ❌ getRules missing keys", Object.keys(fullRules || {}))
  process.exit(1)
}
