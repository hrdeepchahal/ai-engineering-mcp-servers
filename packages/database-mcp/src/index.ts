/**
 * Database MCP Server — Composition Root
 *
 * Wires together all registry, prompt, tool, and resource handlers.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// ─── Registries ──────────────────────────────────────────────────────────────
import { PromptRegistry } from './registry/prompt.registry.js';
import { ToolRegistry } from './registry/tool.registry.js';

// ─── Prompt Handlers ─────────────────────────────────────────────────────────
import { SchemaDesignPromptHandler } from './handlers/prompts/schema-design.handler.js';
import { QueryReviewPromptHandler } from './handlers/prompts/query-review.handler.js';
import { IncidentResponsePromptHandler } from './handlers/prompts/incident-response.handler.js';
import { MigrationPlannerPromptHandler } from './handlers/prompts/migration-planner.handler.js';

// ─── Tool Handlers ───────────────────────────────────────────────────────────
import { AnalyzeQueryToolHandler } from './handlers/tools/query/analyze-query.handler.js';
import { QueryOptimizerToolHandler } from './handlers/tools/query/query-optimizer.handler.js';
import { SuggestIndexesToolHandler } from './handlers/tools/index/suggest-indexes.handler.js';
import { SchemaDesignerToolHandler } from './handlers/tools/schema/schema-designer.handler.js';
import { SchemaReviewToolHandler } from './handlers/tools/schema/schema-review.handler.js';
import { ErdGeneratorToolHandler } from './handlers/tools/schema/erd-generator.handler.js';
import { GenerateMigrationToolHandler } from './handlers/tools/migration/generate-migration.handler.js';
import { TransactionAdvisorToolHandler } from './handlers/tools/transactions/transaction-advisor.handler.js';
import { SecurityReviewToolHandler } from './handlers/tools/security/security-review.handler.js';
import { TypeormEntityGeneratorToolHandler } from './handlers/tools/orm/typeorm-entity-generator.handler.js';
import { PrismaSchemaGeneratorToolHandler } from './handlers/tools/orm/prisma-schema-generator.handler.js';
import { SequelizeModelGeneratorToolHandler } from './handlers/tools/orm/sequelize-model-generator.handler.js';
import { NestjsRepositoryReviewerToolHandler } from './handlers/tools/ops/nestjs-repository-reviewer.handler.js';
import { ConnectionPoolAnalyzerToolHandler } from './handlers/tools/connections/connection-pool-analyzer.handler.js';
import { ConnectionLeakDetectorToolHandler } from './handlers/tools/connections/connection-leak-detector.handler.js';

// ─── Knowledge & Rules ───────────────────────────────────────────────────────
import { DB_PRO_RULES } from './rules/db-rules.js';
import { ANTI_PATTERNS, formatAntiPatterns } from './knowledge/anti-patterns.js';
import { INDEX_PATTERNS } from './knowledge/index-patterns.js';
import { PAGINATION_PATTERNS } from './knowledge/pagination-patterns.js';
import { MYSQL_FEATURES, MYSQL_QUIRKS } from './knowledge/mysql-patterns.js';
import { POSTGRES_FEATURES, POSTGRES_QUIRKS, POSTGRES_INDEX_TYPES } from './knowledge/postgres-patterns.js';
import { DESIGN_PATTERNS } from './knowledge/patterns/design-patterns.js';
import { INCIDENT_RUNBOOK, NESTJS_POOLING_BEST_PRACTICES } from './knowledge/connection-patterns.js';

// ─── Wire up Registries ───────────────────────────────────────────────────────
const promptRegistry = new PromptRegistry()
  .register(new SchemaDesignPromptHandler())
  .register(new QueryReviewPromptHandler())
  .register(new IncidentResponsePromptHandler())
  .register(new MigrationPlannerPromptHandler());

const toolRegistry = new ToolRegistry()
  .register(new AnalyzeQueryToolHandler())
  .register(new QueryOptimizerToolHandler())
  .register(new SuggestIndexesToolHandler())
  .register(new SchemaDesignerToolHandler())
  .register(new SchemaReviewToolHandler())
  .register(new ErdGeneratorToolHandler())
  .register(new GenerateMigrationToolHandler())
  .register(new TransactionAdvisorToolHandler())
  .register(new SecurityReviewToolHandler())
  .register(new TypeormEntityGeneratorToolHandler())
  .register(new PrismaSchemaGeneratorToolHandler())
  .register(new SequelizeModelGeneratorToolHandler())
  .register(new NestjsRepositoryReviewerToolHandler())
  .register(new ConnectionPoolAnalyzerToolHandler())
  .register(new ConnectionLeakDetectorToolHandler());

// ─── Server ───────────────────────────────────────────────────────────────────
const server = new Server(
  { name: 'database-pro-mcp-server', version: '1.0.0' },
  { capabilities: { prompts: {}, tools: {}, resources: {} } },
);

// ─── Prompts ──────────────────────────────────────────────────────────────────
server.setRequestHandler(ListPromptsRequestSchema, async () => ({
  prompts: promptRegistry.listDefinitions(),
}));

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  return promptRegistry.handle(name, (args ?? {}) as Record<string, string | undefined>);
});

// ─── Tools ────────────────────────────────────────────────────────────────────
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: toolRegistry.listDefinitions(),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  return toolRegistry.handle(name, (args ?? {}) as Record<string, unknown>);
});

// ─── Resources ────────────────────────────────────────────────────────────────
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  const promptResources = promptRegistry.listDefinitions().map((def) => ({
    uri: `db-pro://prompt/${def.name}`,
    name: `Prompt: ${def.name}`,
    description: def.description || `Prompt template for ${def.name}`,
    mimeType: 'text/markdown',
  }));

  return {
    resources: [
      {
        uri: 'db-pro://rules',
        name: 'Database Pro Master Rules',
        description: 'Full design, query, and performance rules for MySQL and PostgreSQL',
        mimeType: 'text/plain',
      },
      {
        uri: 'db-pro://anti-patterns',
        name: 'Database Anti-Patterns Catalogue',
        description: 'Curated list of 50+ common SQL and schema anti-patterns',
        mimeType: 'text/markdown',
      },
      {
        uri: 'db-pro://mysql-vs-postgres',
        name: 'MySQL vs PostgreSQL Differences',
        description: 'Comparison of EXPLAIN formats, row locking, auto-indices, and specific quirks',
        mimeType: 'text/markdown',
      },
      {
        uri: 'db-pro://schema-patterns',
        name: 'Common Schema Patterns',
        description: 'Ready-to-use schema designs for soft deletes, audit trails, and multi-tenancy',
        mimeType: 'text/markdown',
      },
      {
        uri: 'db-pro://index-recipes',
        name: 'Index Sizing & Design Recipes',
        description: 'Best practices for single, composite, covering, and partial indexes',
        mimeType: 'text/markdown',
      },
      {
        uri: 'db-pro://production-runbooks',
        name: 'Production Troubleshooting Guides',
        description: '9-step incident response playbook for CPU spikes, connection exhaustions, and lock timeouts',
        mimeType: 'text/markdown',
      },
      ...promptResources,
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  if (uri.startsWith('db-pro://prompt/')) {
    const promptName = uri.replace('db-pro://prompt/', '');
    try {
      const result = promptRegistry.handle(promptName, {});
      const content = result.messages
        .map((m) => (m.content.type === 'text' ? m.content.text : ''))
        .join('\n');
      return {
        contents: [{ uri, mimeType: 'text/markdown', text: content }],
      };
    } catch (err) {
      throw new Error(`Prompt resource not found: ${uri}`);
    }
  }

  const mysqlvsPgText = [
    `# MySQL vs PostgreSQL Comparison`,
    `## MySQL Features`,
    MYSQL_FEATURES.map(f => `### ${f.name}\nSyntax: \`${f.syntax}\`\nCaveat: ${f.caveat}`).join('\n\n'),
    `## MySQL Quirks`,
    MYSQL_QUIRKS.map(q => `### ${q.name}\n${q.detail}`).join('\n\n'),
    `## PostgreSQL Index Types`,
    POSTGRES_INDEX_TYPES.map(i => `### ${i.name}\nUse case: ${i.useCase}\nSyntax: \`${i.syntax}\``).join('\n\n'),
    `## PostgreSQL Features`,
    POSTGRES_FEATURES.map(f => `### ${f.name}\nSyntax: \`${f.syntax}\`\nCaveat: ${f.caveat}`).join('\n\n'),
    `## PostgreSQL Quirks`,
    POSTGRES_QUIRKS.map(q => `### ${q.name}\n${q.detail}`).join('\n\n')
  ].join('\n\n');

  const schemaPatternsText = [
    `# Common Schema Design Patterns`,
    DESIGN_PATTERNS.map(p => `## ${p.name}\n*   **Description:** ${p.description}\n*   **DDL:**\n\`\`\`sql\n${p.ddlExample}\n\`\`\`\n*   **ORM Model:**\n\`\`\`typescript\n${p.ormExample}\n\`\`\`\n*   **Best Practices:**\n${p.bestPractices.map(b => `    *   ${b}`).join('\n')}`).join('\n\n')
  ].join('\n\n');

  const indexRecipesText = [
    `# Index Design Best Practices & Recipes`,
    INDEX_PATTERNS.map(p => `## ${p.name}\n*   **Description:** ${p.description}\n*   **Rationale:** ${p.rationale}\n*   **Example:**\n\`\`\`sql\n${p.example}\n\`\`\`\n*   **Rules:**\n${p.rules.map(r => `    *   ${r}`).join('\n')}`).join('\n\n')
  ].join('\n\n');

  const runbooksText = [
    `# Production Troubleshooting Runbook`,
    `## Connection Sizing Guidelines & Incident Runbooks`,
    `### 9-Step Incident Response Playbook`,
    INCIDENT_RUNBOOK.map((step, idx) => `${idx + 1}. ${step}`).join('\n'),
    `### NestJS Pooling Configuration Best Practices`,
    `#### Sequelize:`,
    `\`\`\`typescript\n${NESTJS_POOLING_BEST_PRACTICES.sequelize}\n\`\`\``,
    `#### TypeORM:`,
    `\`\`\`typescript\n${NESTJS_POOLING_BEST_PRACTICES.typeorm}\n\`\`\``,
    `#### Prisma:`,
    `\`\`\`typescript\n${NESTJS_POOLING_BEST_PRACTICES.prisma}\n\`\`\``
  ].join('\n\n');

  const resourceMap: Record<string, { mimeType: string; text: string }> = {
    'db-pro://rules': { mimeType: 'text/plain', text: DB_PRO_RULES },
    'db-pro://anti-patterns': { mimeType: 'text/markdown', text: formatAntiPatterns(ANTI_PATTERNS) },
    'db-pro://mysql-vs-postgres': { mimeType: 'text/markdown', text: mysqlvsPgText },
    'db-pro://schema-patterns': { mimeType: 'text/markdown', text: schemaPatternsText },
    'db-pro://index-recipes': { mimeType: 'text/markdown', text: indexRecipesText },
    'db-pro://production-runbooks': { mimeType: 'text/markdown', text: runbooksText },
  };

  const resource = resourceMap[uri];
  if (!resource) throw new Error(`Resource not found: ${uri}`);

  return { contents: [{ uri, ...resource }] };
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const transport = new StdioServerTransport();
await server.connect(transport);
