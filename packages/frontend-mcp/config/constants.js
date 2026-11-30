"use strict"

// ---------------------------------------------------------------------------
// config/constants.js — App-wide constants
//
// Single source of truth for all fixed values used across the MCP server.
// Never import PORT or VERSION directly in server.js or services — always
// import from here so changes propagate everywhere automatically.
// ---------------------------------------------------------------------------

// HOST from env = full base URL e.g. "http://localhost:4000" — used everywhere
const _hostFromEnv = process.env.HOST || "http://localhost"
const _portFromEnv = process.env.PORT || 4000
const _parsed = new URL(`${_hostFromEnv}:${_portFromEnv}`)

const constants = {
  HOST: _hostFromEnv,
  HOSTNAME: _parsed.hostname,
  PORT: _portFromEnv,
  MCP_VERSION: "0.1.0",

  // Environment
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_DEV: (process.env.NODE_ENV || "development") === "development",

  // MCP identity
  MCP_NAME: "Frontend MCP",
  MCP_DESCRIPTION:
    "Local MCP server — central AI engineering brain for frontend development workflows",

  // API
  API_PREFIX: "", // No prefix for now. Future: "/api/v1"

  // Intelligence Enums
  PROJECT_TYPES: {
    REACT: "react",
    NEXT: "next",
    VITE: "vite",
    UNKNOWN: "unknown",
  },
}

module.exports = constants
