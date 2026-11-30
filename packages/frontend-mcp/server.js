"use strict"

// Load .env into process.env before any other module reads it
require("dotenv").config()

const express = require("express")
const cors = require("cors")
const constants = require("./config/constants")
const rulesService = require("./services/rulesService")
const promptsService = require("./services/promptsService")
const workspaceService = require("./services/workspaceService")
const templatesService = require("./services/templatesService")
const contextPipeline = require("./core/contextPipeline")

const app = express()
const PORT = constants.PORT
const HOSTNAME = constants.HOSTNAME

// ---------------------------------------------------------------------------
// Parse Workspace Argument
// ---------------------------------------------------------------------------
// Provide path via CLI arg or ENV
const args = process.argv.slice(2)
let targetWorkspace = process.env.WORKSPACE_PATH || null
const workspaceArg = args.find((a) => a.startsWith("--workspace="))
if (workspaceArg) {
  targetWorkspace = workspaceArg.split("=")[1]
}
workspaceService.init(targetWorkspace)

// ---------------------------------------------------------------------------
// Bootstrap — verify all services load cleanly at startup.
// Broken rules or a missing prompt file = loud crash here, not a silent
// failure when the first API consumer asks for context.
// ---------------------------------------------------------------------------

const fs = require("fs")
const path = require("path")
const paths = require("./config/paths")
const logger = require("./services/logger")

// 1. Verify critical directories exist
const requiredDirs = [paths.rulesDir, paths.promptsDir]
for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) {
    logger.logError(
      { event: "startup_warn", dir },
      "Required directory missing — server may crash if required files are missing",
    )
  }
}

// 2. Load services
const ruleVersions = rulesService.getRuleVersions()
const promptMeta = promptsService.getPromptMetadata()

logger.log({
  event: "startup",
  name: constants.MCP_NAME,
  version: constants.MCP_VERSION,
})
logger.log({
  event: "startup_rules",
  architectureVersion: ruleVersions.architectureVersion,
  packagePoliciesVersion: ruleVersions.packagePoliciesVersion,
})
logger.log({
  event: "startup_prompt",
  filename: promptMeta.filename,
  sizeBytes: promptMeta.sizeBytes,
})

templatesService.init()

// Load Intelligence Engine
const projectTypeDetector = require("./services/projectTypeDetector")
projectTypeDetector.init()
if (workspaceService.getWorkspaceMeta().isConfigured) {
  const detectedType = projectTypeDetector.detect(
    workspaceService.getWorkspaceMeta().path,
  )
  logger.log({ event: "startup_detect", projectType: detectedType })

  if (detectedType !== constants.PROJECT_TYPES.UNKNOWN) {
    const adapterPath = path.join(paths.projectTypesDir, detectedType)
    if (!fs.existsSync(adapterPath)) {
      logger.logError(
        { event: "startup_warn", detectedType, expectedAdapterPath: adapterPath },
        "Project intelligence detected framework but its adapter folder is missing. Framework-specific templates will not be loaded.",
      )
    }
  }
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

app.use(cors())
app.use(express.json())
app.use(logger.requestLogger)

// Rate limiting — 120 req/min per IP (protects against pathological AI client loops)
const rateLimitMap = new Map()
app.use((req, res, next) => {
  const key = req.ip || "unknown"
  const now = Date.now()
  const entry = rateLimitMap.get(key) ?? { count: 0, windowStart: now }
  if (now - entry.windowStart > 60_000) {
    entry.count = 0
    entry.windowStart = now
  }
  entry.count++
  rateLimitMap.set(key, entry)
  if (entry.count > 120) {
    return res
      .status(429)
      .json({ version: constants.MCP_VERSION, error: "Rate limit exceeded. Max 120 req/min." })
  }
  next()
})

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

const mcpRoutes = require("./routes/mcpRoutes")
app.use("/", mcpRoutes)

// ---------------------------------------------------------------------------
// Global error handler — always returns JSON (never HTML)
// Must be registered after all routes; Express identifies it by its 4 arguments.
// ---------------------------------------------------------------------------

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  logger.logError({ event: "unhandled_error", method: req.method, path: req.path }, err)
  res.status(err.status || err.statusCode || 500).json({
    version: constants.MCP_VERSION,
    error: err.message || "Internal Server Error",
  })
})

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------

app.listen(PORT, HOSTNAME, () => {
  logger.log({
    event: "server_start",
    url: constants.HOST + ":" + PORT,
    healthCheck: constants.HOST + ":" + PORT + "/health",
  })
})
