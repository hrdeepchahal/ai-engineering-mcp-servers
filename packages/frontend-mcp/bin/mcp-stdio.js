#!/usr/bin/env node
"use strict"

/**
 * MCP stdio bridge: speaks MCP over stdin/stdout and forwards tool calls to the
 * local HTTP API (server.js). Cursor starts this process; the HTTP server is
 * spawned automatically if not already running.
 *
 * Usage (via Cursor mcp.json):
 *   "command": "node",
 *   "args": ["/full/path/to/bin/mcp-stdio.js"],
 *   "env": {
 *     "WORKSPACE_PATH": "/path/to/your/project",
 *     "HOST": "http://localhost",
 *     "PORT": "4000"
 *   }
 * HOST and PORT are read from env across the project (server and this bridge).
 */

const path = require("path")
const http = require("http")
const { spawn } = require("child_process")

const { z } = require("zod")
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js")
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js")
const constants = require("../config/constants.js")

const REPO_ROOT = path.resolve(__dirname, "..")
const SERVER_SCRIPT = path.join(REPO_ROOT, "server.js")
// Host/port from env (e.g. Cursor mcp.json "env") or constants — same as server so one config for the whole project
const HOST = process.env.MCP_HTTP_HOST || process.env.HOST || constants.HOST
const PORT = parseInt(process.env.MCP_HTTP_PORT || process.env.PORT, 10) || constants.PORT
const BASE_URL = `${HOST}:${PORT}`

let httpServerProcess = null

function logStderr(...args) {
  console.error("[mcp-stdio]", ...args)
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 15000 }, (res) => {
      let body = ""
      res.on("data", (chunk) => { body += chunk })
      res.on("end", () => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${body}`))
          return
        }
        try {
          resolve(JSON.parse(body))
        } catch (e) {
          reject(e)
        }
      })
    })
    req.on("error", reject)
    req.on("timeout", () => {
      req.destroy()
      reject(new Error("Request timeout"))
    })
  })
}

function waitForHealth(timeoutMs) {
  const deadline = Date.now() + timeoutMs
  return new Promise((resolve, reject) => {
    function attempt() {
      fetchJson(`${BASE_URL}/health`)
        .then(() => resolve())
        .catch((err) => {
          if (Date.now() >= deadline) {
            reject(new Error(`Server did not become ready in ${timeoutMs}ms: ${err.message}`))
            return
          }
          setTimeout(attempt, 200)
        })
    }
    attempt()
  })
}

function startHttpServer() {
  return new Promise((resolve, reject) => {
    const env = {
      ...process.env,
      WORKSPACE_PATH: process.env.WORKSPACE_PATH || "",
      SCHEME: process.env.SCHEME || "http",
      HOST: HOST,
      PORT: String(PORT),
    }
    const child = spawn(process.execPath, [SERVER_SCRIPT], {
      cwd: REPO_ROOT,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    })
    httpServerProcess = child
    child.stdout.on("data", (d) => logStderr("server stdout:", d.toString().trim()))
    child.stderr.on("data", (d) => logStderr("server stderr:", d.toString().trim()))
    child.on("error", (err) => {
      httpServerProcess = null
      reject(err)
    })
    child.on("exit", (code, signal) => {
      httpServerProcess = null
      if (code !== 0 && code != null) logStderr("server exited", code, signal)
    })
    waitForHealth(12000)
      .then(resolve)
      .catch((err) => {
        child.kill()
        httpServerProcess = null
        reject(err)
      })
  })
}

async function ensureServer() {
  try {
    await fetchJson(`${BASE_URL}/health`)
    return
  } catch (_) {
    /* not running */
  }
  logStderr("Starting HTTP server at", BASE_URL, "...")
  await startHttpServer()
  logStderr("HTTP server ready.")
}

async function main() {
  await ensureServer()

  const server = new McpServer({
    name: constants.MCP_NAME,
    version: constants.MCP_VERSION,
  })

  server.tool(
    "get_auto_context",
    "Returns full context: rules, templates list, prompt metadata, project type and conflicts.",
    {},
    async () => {
      const data = await fetchJson(`${BASE_URL}/auto-context`)
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] }
    },
  )

  server.tool(
    "get_rules",
    "Returns merged rules (architecture, packagePolicies, namingConventions, codeStandards) for the current project type and workspace.",
    {},
    async () => {
      const data = await fetchJson(`${BASE_URL}/rules`)
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] }
    },
  )

  server.tool(
    "get_templates",
    "Lists available templates (id, type, framework, displayName, description).",
    {},
    async () => {
      const data = await fetchJson(`${BASE_URL}/templates`)
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] }
    },
  )

  server.tool(
    "get_template",
    "Returns the full template definition for the given id (parameters and template body).",
    z.object({ id: z.string().describe("Template id from get_templates") }),
    async ({ id }) => {
      const data = await fetchJson(`${BASE_URL}/templates/${encodeURIComponent(id)}`)
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] }
    },
  )

  server.tool(
    "get_scaffold_instructions",
    "Call this when the user asks to create a new React app or Next.js app in an empty or new folder (e.g. 'create a react app', 'create next app'). Returns scaffold steps (commands to run) plus MCP rules and templates for that stack so you can create the app then generate all code following MCP structure. Use projectType 'vite-react' for React/Vite apps, 'next' for Next.js apps.",
    z.object({
      projectType: z
        .enum(["vite-react", "next"])
        .describe(
          "Use 'vite-react' when the user wants a React app (Vite + React). Use 'next' when the user wants a Next.js app.",
        ),
    }),
    async ({ projectType }) => {
      const url = `${BASE_URL}/scaffold?projectType=${encodeURIComponent(projectType)}`
      const data = await fetchJson(url)
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] }
    },
  )

  const transport = new StdioServerTransport()
  await server.connect(transport)

  const shutdown = () => {
    if (httpServerProcess) {
      httpServerProcess.kill()
      httpServerProcess = null
    }
    process.exit(0)
  }
  process.on("SIGINT", shutdown)
  process.on("SIGTERM", shutdown)
}

main().catch((err) => {
  logStderr("Fatal:", err)
  if (httpServerProcess) {
    httpServerProcess.kill()
  }
  process.exit(1)
})
