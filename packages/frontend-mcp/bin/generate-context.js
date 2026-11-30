#!/usr/bin/env node
"use strict"

/**
 * CLI Tool: Context Generator (Week 2, Day 4)
 *
 * Usage:
 *   node bin/generate-context.js --workspace=/path/to/project
 *
 * Behavior:
 *   - Parses the target workspace
 *   - Generates the canonical `.mcp/context.json`
 *   - Creates the `.mcp/` directory inside the target project if missing
 *   - Writes the file and exits gracefully
 */

const fs = require("fs")
const path = require("path")

// 1. Verify critical configurations exist before booting services
const mcpPaths = require("../config/paths")
const requiredDirs = [mcpPaths.rulesDir, mcpPaths.promptsDir]
for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) {
    console.error(
      `[MCP FATAL] Required directory missing from MCP Engine: ${dir}`,
    )
    console.error(`Please ensure the Local MCP repo is complete. Exiting.`)
    process.exit(1)
  }
}

// 2. Load Services
const workspaceService = require("../services/workspaceService")
const contextPipeline = require("../core/contextPipeline")

// 3. Parse Workspace Argument
const args = process.argv.slice(2)
let targetWorkspace = process.env.WORKSPACE_PATH || null
const workspaceArg = args.find((a) => a.startsWith("--workspace="))
if (workspaceArg) {
  targetWorkspace = workspaceArg.split("=")[1]
}

if (!targetWorkspace) {
  console.error("[MCP ERROR] No workspace provided.")
  console.error(
    "Usage: node bin/generate-context.js --workspace=/path/to/project",
  )
  process.exit(1)
}

// 4. Initialize Workspace
workspaceService.init(targetWorkspace)
const meta = workspaceService.getWorkspaceMeta()

if (!meta.isConfigured || !meta.path) {
  console.error(
    `[MCP ERROR] Failed to initialize workspace at: ${targetWorkspace}`,
  )
  process.exit(1)
}

console.log(`[MCP] Generating context for: ${meta.name}...`)

// 5. Generate Payload
const payload = contextPipeline.generate()

// 6. Write to Output Path
const mcpDir = path.join(meta.path, ".mcp")
if (!fs.existsSync(mcpDir)) {
  fs.mkdirSync(mcpDir, { recursive: true })
}

const outFile = path.join(mcpDir, "context.json")
try {
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2))
  console.log(`[MCP SUCCESS] Wrote .mcp/context.json to: ${mcpDir}`)
} catch (err) {
  console.error(`[MCP ERROR] Failed to write context file to ${outFile}`, err)
  process.exit(1)
}
