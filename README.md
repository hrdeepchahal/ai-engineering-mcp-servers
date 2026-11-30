# AI Engineering MCP Servers

A collection of three [Model Context Protocol](https://modelcontextprotocol.io) (MCP) servers that turn AI coding assistants (Cursor and other MCP clients) into senior engineers who follow your team's standards.

Each server ships the rules, patterns and templates for one part of the stack, so the AI writes code that matches your architecture instead of generic examples.

| Server | What it does | Stack |
|--------|--------------|-------|
| [database-mcp](packages/database-mcp) | Senior DBA for MySQL and PostgreSQL: schema review, query optimization, index suggestions, ORM model and migration generation, connection and transaction analysis | TypeScript, MCP SDK, Zod |
| [frontend-mcp](packages/frontend-mcp) | Frontend engineering brain: architecture rules, folder structure, component templates and coding standards for React and Next.js projects | Node.js, Express, MCP SDK |
| [nestjs-mcp](packages/nestjs-mcp) | NestJS architect: chunked rule engine and production boilerplates for NestJS, Sequelize and TypeScript backends | TypeScript, MCP SDK, Zod |

## Why

AI assistants write working code, but not always code that fits an existing codebase. These servers give the assistant the context a senior engineer on the team would have: folder structure, naming, validation, data access patterns and security rules. The rules are split into small chunks, so the assistant only loads what the current task needs and keeps token use low.

## Getting started

Each server is an independent Node.js package. Pick one, then:

```bash
cd packages/<server>
npm install
npm run build   # database-mcp and nestjs-mcp
npm start
```

See each package's README for MCP client configuration.

## Repository layout

```
packages/
├── database-mcp/   MySQL and PostgreSQL DBA assistant
├── frontend-mcp/   React / Next.js frontend standards server
└── nestjs-mcp/     NestJS backend architecture server
```

## Credits

Built by [Hardeep Singh](https://github.com/hrdeepchahal).

`nestjs-mcp` was built together with [Happy (HappyGujjars)](https://github.com/HappyGujjars), who also contributed to `frontend-mcp`.
