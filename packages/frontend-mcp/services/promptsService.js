"use strict"

const fs = require("fs")
const path = require("path")
const paths = require("../config/paths")

// ---------------------------------------------------------------------------
// promptsService — System prompt loader
//
// Responsibilities:
//   - Load prompts/AGENT_SYSTEM_PROMPT.md at startup
//   - Expose a clean internal API (no HTTP awareness here)
//   - Provide prompt metadata for /auto-context payload (Day 5)
//
// Usage:
//   const promptsService = require("./services/promptsService")
//   const text     = promptsService.getSystemPrompt()
//   const meta     = promptsService.getPromptMetadata()
//   const filePath = promptsService.getSystemPromptPath()
// ---------------------------------------------------------------------------

const PROMPT_FILE = paths.agentSystemPrompt

/**
 * Load the agent system prompt from disk.
 * Uses fs.readFileSync — synchronous and simple for a file read at startup.
 * For future hot-reload support, replace with fs.watch + async reload.
 *
 * @returns {string} Raw markdown content of the prompt file
 */
function loadPromptFile(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8")
  } catch (err) {
    if (err.code === "ENOENT") {
      throw new Error(
        `[promptsService] Prompt file not found: ${filePath}\n` +
          `Make sure "AGENT_SYSTEM_PROMPT.md" exists in the prompts/ directory.`,
      )
    }
    throw new Error(
      `[promptsService] Failed to read prompt file: ${err.message}`,
    )
  }
}

// ---------------------------------------------------------------------------
// Load prompt at module load time (synchronous — same pattern as rulesService)
// Any load error crashes startup intentionally.
// ---------------------------------------------------------------------------

const systemPromptContent = loadPromptFile(PROMPT_FILE)
const loadedAt = new Date().toISOString()

// ---------------------------------------------------------------------------
// Public internal API
// ---------------------------------------------------------------------------

/**
 * Returns the full raw markdown content of AGENT_SYSTEM_PROMPT.md.
 * Used by /auto-context (Day 5) to include prompt content or reference.
 *
 * @returns {string} Markdown string
 */
function getSystemPrompt() {
  return systemPromptContent
}

/**
 * Returns the absolute path to the system prompt file.
 * Used in /auto-context to give agents a file reference they can follow.
 *
 * @returns {string} Absolute path
 */
function getSystemPromptPath() {
  return PROMPT_FILE
}

/**
 * Returns lightweight metadata about the loaded prompt.
 * Used in startup logs and /auto-context payload.
 *
 * @returns {{ filename: string, sizeBytes: number, loadedAt: string, path: string }}
 */
function getPromptMetadata() {
  return {
    filename: path.basename(PROMPT_FILE),
    sizeBytes: Buffer.byteLength(systemPromptContent, "utf8"),
    loadedAt: loadedAt,
    path: PROMPT_FILE,
  }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  getSystemPrompt,
  getSystemPromptPath,
  getPromptMetadata,
}
