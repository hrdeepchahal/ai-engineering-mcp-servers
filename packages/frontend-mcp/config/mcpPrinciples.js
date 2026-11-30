"use strict"

// ---------------------------------------------------------------------------
// config/mcpPrinciples.js — Structured MCP design principles
//
// Machine-readable representation of the core MCP authority model.
// Used by:
//   - services/rulesService.js   (conflict mode resolution)
//   - services/promptsService.js (prompt metadata)
//   - GET /auto-context          (context payload — Day 5)
//   - GET /rules                 (rules payload — Week 5)
//
// This is the single source of truth for:
//   - Authority level definitions
//   - Conflict mode enum + behavior descriptions
//   - Unknown package rule
//   - Enforcement behavior
// ---------------------------------------------------------------------------

const mcpPrinciples = {
  version: "0.1.0",

  // -------------------------------------------------------------------------
  // Authority Levels
  // Every rule in the MCP belongs to one of two authority levels.
  // -------------------------------------------------------------------------
  authorityLevels: {
    LEVEL_1: {
      id: "level-1",
      name: "Absolute Authority",
      description:
        "Always enforced, no exceptions, cannot be overridden by user requests or project config.",
      appliesTo: [
        "Folder structure",
        "File placement",
        "Architecture patterns",
      ],
      canBeOverridden: false,
      onViolation: "block",
    },
    LEVEL_2: {
      id: "level-2",
      name: "Policy-Based Authority",
      description:
        "Enforced only if the package or pattern is explicitly listed in package-policies.json.",
      appliesTo: [
        "Package choices",
        "Library preferences",
        "Naming conventions",
        "Code standards",
      ],
      canBeOverridden: true,
      onViolation: "depends on conflictMode",
    },
  },

  // -------------------------------------------------------------------------
  // Conflict Modes
  // Each package category in package-policies.json sets its own conflictMode.
  // -------------------------------------------------------------------------
  conflictModes: {
    STRICT: {
      id: "strict",
      description:
        "Refuse to use the non-standard package. Block and explain why. No user override.",
      requiresUserInput: false,
      example:
        "HTTP client: axios is strict for REST. AI will not use fetch for REST API calls.",
    },
    WARN: {
      id: "warn",
      description:
        "Use the MCP-preferred package for new code. Notify user of the conflict but proceed.",
      requiresUserInput: false,
      example:
        "Icons: lucide-react preferred. AI uses it, notifies user if project has react-icons.",
    },
    ADAPTIVE: {
      id: "adaptive",
      description:
        "Detect what is already in the project and silently follow it. No comment to user.",
      requiresUserInput: false,
      example:
        "Animation: framer-motion preferred but if project has GSAP, AI just uses GSAP.",
    },
    ASK: {
      id: "ask",
      description:
        "Pause before generating code. Present a clear question to user. Act based on answer.",
      requiresUserInput: true,
      example:
        "CSS: If project uses Sass, AI asks: 'Should I use Tailwind instead? (yes/no)'",
      aiMustInclude: "askRequired: true in context conflicts array",
    },
  },

  // -------------------------------------------------------------------------
  // Unknown Package Rule
  // If a package/tool is NOT listed in package-policies.json → no interference.
  // -------------------------------------------------------------------------
  unknownPackageRule: {
    id: "follow-user-freely",
    description:
      "If a package or tool is not listed in package-policies.json, the AI must not interfere. Follow the user's choice freely. No warning, no question, no conflict — just execute.",
  },

  // -------------------------------------------------------------------------
  // Scope Definitions
  // Two execution scopes for the validation engine (Week 5).
  // -------------------------------------------------------------------------
  validationScopes: {
    ARCHITECTURE: {
      id: "architecture",
      description:
        "Always runs. Validates folder structure and file placement against architecture.json.",
      authority: "level-1",
      canBeSkipped: false,
    },
    PACKAGE: {
      id: "package",
      description:
        "Policy-based. Only runs for packages listed in package-policies.json.",
      authority: "level-2",
      canBeSkipped: true,
    },
  },

  // -------------------------------------------------------------------------
  // Framework Scope
  // -------------------------------------------------------------------------
  frameworkScope: {
    current: ["react"],
    planned: ["next", "vite-react"],
    coreIsFrameworkAgnostic: true,
    adapterPath: "project-types/<type>/",
  },
}

module.exports = mcpPrinciples
