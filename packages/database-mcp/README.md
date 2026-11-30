# Database Pro MCP Server

An MCP (Model Context Protocol) server that gives AI coding assistants the knowledge of a senior DBA for **MySQL and PostgreSQL**. It reviews schemas, optimizes queries, suggests indexes, generates ORM models and migrations, and helps with production database incidents.

It is a pure-knowledge server: no live database connection is needed. It reasons from the schemas, queries and logs you pass in.

## Tools

| Area | Tools |
|------|-------|
| Schema | `schema_review`, `schema_designer`, `erd_generator` |
| Queries | `analyze_query`, `query_optimizer`, `suggest_indexes` |
| ORM code generation | `prisma_schema_generator`, `typeorm_entity_generator`, `sequelize_model_generator` |
| Migrations | `generate_migration` |
| Connections | `connection_pool_analyzer`, `connection_leak_detector` |
| Transactions | `transaction_advisor` |
| Security | `security_review` |
| NestJS | `nestjs_repository_reviewer` (finds N+1 queries, missing transactions and unsafe queries in repositories) |

Prompts are also included for schema design, query review, migration planning and incident response.

## Getting started

```bash
npm install
npm run build
npm start        # runs the server over stdio
```

Add it to your MCP client (Cursor or any other MCP-compatible IDE):

```json
{
  "mcpServers": {
    "database-pro": {
      "command": "node",
      "args": ["/absolute/path/to/packages/database-mcp/dist/index.js"]
    }
  }
}
```

## Project structure

```
src/
├── index.ts          Server entry (stdio transport)
├── registry/         Tool and prompt registration
├── handlers/
│   ├── tools/        One handler per tool, grouped by area
│   └── prompts/      Guided prompt handlers
├── knowledge/        MySQL, PostgreSQL, indexing, pagination and anti-pattern knowledge
└── rules/            Schema, query, performance and general DB rules
```

The design and roadmap are in [docs/implementation-plan.md](docs/implementation-plan.md).

## Tech stack

TypeScript, Node.js, `@modelcontextprotocol/sdk`, Zod.
