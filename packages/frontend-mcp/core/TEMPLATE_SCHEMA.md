# MCP Template Schema Contract

This file defines the canonical schema for MCP Code Templates. Templates provide AI agents with exact scaffolding and code structures conforming to the Level-1 Architecture rules.

## Template Location & Format

Templates MUST be stored as `.json` files within a project-type template directory (e.g., `project-types/react/templates/[category]/`). By grouping templates by category, agents can easily filter the available boilerplate.

## Schema Types

### Root Object

```typescript
interface McpTemplate {
  id: string // Unique identifier (e.g., 'react-functional-component')
  type: string // The category e.g., "component", "form", "hook"
  framework: string // e.g., "react", "nextjs", "agnostic"
  metadata: {
    displayName: string // Human-readable name
    description: string // Context for the AI on *when* to use this template
    author: string
    version: string
  }
  inputs: Array<{
    name: string // Parameter name (e.g., 'ComponentName')
    type: string // e.g., "string", "boolean"
    description: string // Instructions for the AI on how to determine this value
    required: boolean
  }>
  output: {
    targetPathPattern: string // Where this file MUST be placed (e.g., "src/components/{{ComponentName}}/{{ComponentName}}.tsx")
    coLocatedFiles?: Array<{
      extension: string // e.g., ".module.scss", ".test.tsx"
      template: string // The template content for the co-located file
    }>
  }
  template: string // The primary raw template code, with {{InputName}} placeholders
}
```

## How AI Agents Use Templates

1. **Discovery**: The AI determines a file needs to be generated and queries the MCP server's template endpoint.
2. **Selection**: The AI selects the appropriate template `id` based on its description.
3. **Execution**: The AI parses the required `inputs`, maps the project needs to those inputs, and populates the `template` string placeholders (e.g., `{{ComponentName}}`).
4. **Placement**: The AI strictly writes the output to the `output.targetPathPattern`. It also generates any required `coLocatedFiles`.
