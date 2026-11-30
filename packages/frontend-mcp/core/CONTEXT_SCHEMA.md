# `.mcp/context.json` Schema Contract

This file describes the canonical schema for the `.mcp/context.json` file. This file acts as the primary communication bridge between the Local MCP Server and the AI tools running inside a user's IDE (such as Cursor, Antigravity, or Copilot).

## How Tools Will Read This File

1. **Auto-Discovery:** When an AI agent boots up in a project root, it should look for the existence of `.mcp/context.json`.
2. **Context Injection:** If the file exists, the tool should parse its contents and inject the `rules` and `systemPrompt` metadata into its immediate prompt context.
3. **Continuous Sync (Future):** In later phases, tools may poll or watch this file for changes (e.g., if project dependencies change and cause rule conflicts).

## Unified Consistency

This schema is **100% identical** to the JSON payload returned by the MCP Server's `GET /auto-context` REST API. This means agents can pull it from HTTP, or read it statically from disk.

---

## Schema Types

### Root Object

```typescript
interface McpContext {
  _meta: {
    version: string // MCP server version that generated this file
    generatedAt: string // ISO-8601 timestamp
  }
  project: {
    type: string // e.g., "react", "nextjs", "unknown"
    status: string // e.g., "detected", "static"
    workspace: {
      isConfigured: boolean
      path: string | null
      name: string | null
      hasPackageJson: boolean
    }
  }
  rules: {
    versions: {
      architectureVersion: string
      packagePoliciesVersion: string
      namingConventionsVersion?: string
      codeStandardsVersion?: string
    }
    authorityLevels: {
      level1: string // Architecture rules are absolute; never override
      level2: string // Package/naming/code rules only when listed; unknown = follow user freely
    }
    architecture: ArchitectureRules // From rules/architecture.json
    packagePolicies: PackagePolicies // From rules/package-policies.json
    conflicts: ConflictEntry[] // Package conflicts vs package-policies (Week 5); empty if none
  }
  templates: {
    action: string // Instructions for the AI on how to access templates
    availableCount: number
    list: Array<{
      id: string
      type: string
      framework: string
      displayName: string
      description: string
    }> // Output of templatesService.getAllTemplates()
  }
  systemPrompt: {
    path: string // Absolute path to AGENT_SYSTEM_PROMPT.md
    filename: string // Usually "AGENT_SYSTEM_PROMPT.md"
    sizeBytes: number
    action: string // Actionable instruction telling AI to read this file
  }
}
```

### `rules.architecture` (Level 1)

Defines the strictly enforced structural guidelines for the frontend application.

```typescript
interface ArchitectureRules {
  _meta: {
    version: string
    authority: string
    description: string
    updatedAt: string
    week: string
  }
  projectRoot: Record<string, any>
  src: Record<string, any>
  filePlacementRules: Record<string, any>
  componentFolderStructure: Record<string, any>
  absoluteForbiddenPatterns: Array<{
    pattern: string
    bad: string
    good: string
    severity: string
    reason: string
  }>
  enforcementBehavior: Record<string, any>
  cssRules: Record<string, any>
}
```

### `rules.packagePolicies` (Level 2)

Defines policies based on packages the user chooses to install. Introduces conflict modes.

```typescript
interface PackagePolicies {
  _meta: {
    version: string
    authority: string
    description: string
    conflictModes: Record<string, string>
  }
  unknownPackageRule: string
  unknownPackageRuleNote: string
  categories: Record<
    string,
    {
      preferred: string
      conflictMode: "strict" | "warn" | "adaptive" | "ask"
      askMessage?: string
      preferredPattern?: string
      alternatives: string[]
      forbidden: Array<{ package: string; blockMessage: string }>
      splitRule?: Record<string, any>
      notes: string
    }
  >
}
```

### `rules.conflicts` (Week 5)

Array of detected package conflicts between the workspace `package.json` and `package-policies.json`. Agents use this to apply conflictMode (block, warn, ask). Unknown packages do not appear (silent pass-through).

```typescript
interface ConflictEntry {
  category: string           // e.g. "dateHandling", "css"
  detected: string           // Package found in project (e.g. "moment", "sass")
  preferred: string          // MCP-preferred package
  conflictMode: "strict" | "warn" | "adaptive" | "ask"
  severity: "error" | "warning" | "info"
  askMessage?: string        // Present when conflictMode === "ask"
  askRequired?: boolean      // true when AI must pause and ask user
  blockMessage?: string     // Present when conflictMode === "strict" or forbidden
}
```
