const express = require("express")
const constants = require("../config/constants")
const contextPipeline = require("../core/contextPipeline")
const templatesService = require("../services/templatesService")
const rulesService = require("../services/rulesService")
const projectTypeDetector = require("../services/projectTypeDetector")
const workspaceService = require("../services/workspaceService")
const scaffoldService = require("../services/scaffoldService")

const router = express.Router()

// Input validation helpers
function isValidTemplateId(id) {
  return typeof id === "string" && /^[a-z0-9-_]{1,64}$/.test(id)
}

// Health check
router.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "MCP Running",
    version: constants.MCP_VERSION,
    name: constants.MCP_NAME,
  })
})

// Auto-context endpoint
// Provides a unified JSON payload containing rules and prompt metadata.
// Optional: ?intent=vite-react | ?intent=next to force project type (e.g. empty folder).
router.get("/auto-context", (req, res) => {
  const intent = (req.query.intent || "").trim() || undefined
  if (intent && !scaffoldService.isSupportedProjectType(intent)) {
    return res.status(400).json({
      version: constants.MCP_VERSION,
      error: `Unsupported intent: ${intent}`,
      allowed: scaffoldService.VALID_PROJECT_TYPES,
    })
  }
  const payload = contextPipeline.generate(intent ? { intent } : {})
  res.status(200).json(payload)
})

// ---------------------------------------------------------------------------
// Rules API (Week 5, Day 5)
// ---------------------------------------------------------------------------

router.get("/rules", (req, res) => {
  const projectType = projectTypeDetector.getCurrentProjectType()
  const workspacePath = workspaceService.getWorkspaceMeta().path || null
  const rules = rulesService.getRules(projectType, workspacePath)
  res.status(200).json({ version: constants.MCP_VERSION, ...rules })
})

// ---------------------------------------------------------------------------
// Template API Endpoints (Week 3, Day 3)
// ---------------------------------------------------------------------------

// List all templates (lightweight)
router.get("/templates", (req, res) => {
  const templates = templatesService.getAllTemplates()
  res.status(200).json({ version: constants.MCP_VERSION, templates })
})

// Fetch single template definition by ID
router.get("/templates/:id", (req, res) => {
  const templateId = req.params.id
  if (!isValidTemplateId(templateId)) {
    return res.status(400).json({
      version: constants.MCP_VERSION,
      error: "Invalid template ID. Must match [a-z0-9-_]{1,64}.",
    })
  }
  const templateObj = templatesService.getTemplateById(templateId)

  if (!templateObj) {
    return res
      .status(404)
      .json({ version: constants.MCP_VERSION, error: `Template '${templateId}' not found.` })
  }

  res.status(200).json({ version: constants.MCP_VERSION, ...templateObj })
})

// ---------------------------------------------------------------------------
// Scaffold API (Create-App flow — intent-based)
// ---------------------------------------------------------------------------
// GET /scaffold?projectType=vite-react | projectType=next
// Returns scaffold steps + rules + templates for that project type so the AI
// can create the app in an empty folder then follow MCP structure.
router.get("/scaffold", (req, res) => {
  const projectType = (req.query.projectType || "").trim().toLowerCase()
  if (!projectType) {
    return res.status(400).json({
      version: constants.MCP_VERSION,
      error: "Missing query parameter: projectType",
      allowed: scaffoldService.VALID_PROJECT_TYPES,
    })
  }
  if (!scaffoldService.isSupportedProjectType(projectType)) {
    return res.status(400).json({
      version: constants.MCP_VERSION,
      error: `Unsupported projectType: ${projectType}`,
      allowed: scaffoldService.VALID_PROJECT_TYPES,
    })
  }
  const payload = scaffoldService.getScaffoldPayload(projectType)
  if (!payload) {
    return res.status(400).json({
      version: constants.MCP_VERSION,
      error: `Could not build scaffold for projectType: ${projectType}`,
      allowed: scaffoldService.VALID_PROJECT_TYPES,
    })
  }
  res.status(200).json(payload)
})

module.exports = router
