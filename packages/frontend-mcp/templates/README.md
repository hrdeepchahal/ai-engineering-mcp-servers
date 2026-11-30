# templates/

## Purpose

The `templates/` directory stores all **code generation templates** served by the MCP platform.

Templates are structured definitions that AI agents use to generate consistent, standards-compliant code. Each template defines its type, framework target, required inputs, and output pattern.

## Template Types

| Type         | Description                                         |
| ------------ | --------------------------------------------------- |
| `components` | React component templates                           |
| `forms`      | Form component templates (Formik + Zod)             |
| `hooks`      | Custom hook templates                               |
| `services`   | API service layer templates (RTK Query, axios, SSE) |

## Folder Structure

```
templates/
├── README.md           → This file
├── components/         → React component templates (Week 3)
├── forms/              → Formik form templates (Week 3)
├── hooks/              → Custom hook templates (Week 3)
└── services/           → Service layer templates (Week 3, Day 4–5)
    ├── axiosBaseQuery.ts.template   → Standard RTK base query
    ├── sseHandler.ts.template       → SSE stream handler
    ├── featureApi.ts.template       → RTK API slice
    └── apiUrls.ts.template          → Centralized API URL registry
```

## Template Schema

Each template definition includes:

- `id` — Unique identifier
- `type` — Template category (component / form / hook / service)
- `framework` — Target framework (react / next / vite)
- `inputs` — Required variables / placeholders
- `output` — The generated code structure
- `metadata` — Description, version, author

## How AI Agents Consume Templates

- `GET /templates` — List all templates (filterable by type/framework)
- `GET /templates/:id` — Fetch a specific template definition

## Week

This folder is created in **Week 1, Day 2**. Templates are authored in **Week 3**.
