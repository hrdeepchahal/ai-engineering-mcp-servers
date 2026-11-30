"use strict"

// ---------------------------------------------------------------------------
// logger — Structured request/error logging (Week 6, Day 3)
//
// Local mode: console only. Format: one-line key=value for grep and log aggregation.
// ---------------------------------------------------------------------------

/**
 * @param {object} fields - Key-value pairs to log (strings/numbers; no objects for simplicity).
 */
function log(fields) {
  const parts = Object.entries(fields)
    .map(([k, v]) => `${k}=${typeof v === "string" ? JSON.stringify(v) : v}`)
    .join(" ")
  console.log(`[MCP] ${parts}`)
}

/**
 * Log an error (same format, level=error).
 *
 * @param {object} fields
 * @param {Error|string} [err] - Optional error to append message/stack.
 */
function logError(fields, err) {
  const f = { ...fields, level: "error" }
  if (err) {
    f.message = err instanceof Error ? err.message : String(err)
    if (err instanceof Error && err.stack) f.stack = err.stack
  }
  log(f)
}

/**
 * Express middleware: log each request with method, path, statusCode, durationMs.
 * On res.statusCode >= 400, include statusCode in the log line.
 */
function requestLogger(req, res, next) {
  const start = Date.now()
  res.on("finish", () => {
    const durationMs = Date.now() - start
    const fields = {
      event: "request",
      method: req.method,
      path: req.path || req.url?.split("?")[0] || "",
      statusCode: res.statusCode,
      durationMs,
    }
    if (res.statusCode >= 400) {
      logError(fields)
    } else {
      log(fields)
    }
  })
  next()
}

module.exports = {
  log,
  logError,
  requestLogger,
}
