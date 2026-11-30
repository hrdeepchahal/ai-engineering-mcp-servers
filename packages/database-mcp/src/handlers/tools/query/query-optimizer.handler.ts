import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';
import { DEFERRED_JOIN_EXAMPLE } from '../../../knowledge/pagination-patterns.js';

export class QueryOptimizerToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'query_optimizer',
    description: 'Suggests structural rewrites and optimization opportunities for a SQL query.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The SQL query to optimize'
        },
        schema: {
          type: 'string',
          description: 'Optional DDL schema for context'
        },
        dialect: {
          type: 'string',
          enum: ['mysql', 'postgres'],
          description: 'The database dialect (mysql or postgres)'
        }
      },
      required: ['query', 'dialect']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const query = args.query as string;
    const schema = args.schema as string | undefined;
    const dialect = args.dialect as 'mysql' | 'postgres';

    const optimizations: string[] = [];
    let optimizedQuery = query;

    // Check for OFFSET pagination optimization
    if (/offset\s+[0-9]+/i.test(query) && /limit\s+[0-9]+/i.test(query)) {
      optimizations.push(
        `### 1. Deferred Join Optimization for Pagination\n` +
        `**Why:** Deep OFFSET pagination fetches all columns for matching rows before discarding them. A deferred join retrieves only primary keys via the index, then joins back to fetch full columns for the final page size.\n` +
        `**Recipe:**\n\`\`\`sql\n${DEFERRED_JOIN_EXAMPLE}\n\`\`\``
      );
    }

    // Check for SELECT * optimization
    if (/select\s+\*/i.test(query)) {
      optimizations.push(
        `### 2. Column Projection\n` +
        `**Why:** Replacing \`SELECT *\` with specific required columns reduces network throughput, memory overhead, and allows index-only scans.\n` +
        `**Example Rewrite:**\n\`\`\`sql\n-- Replace SELECT *\nSELECT id, name, created_at FROM ...\n\`\`\``
      );
      optimizedQuery = optimizedQuery.replace(/select\s+\*/i, 'SELECT id, [specific_columns]');
    }

    // Check for function on column in WHERE
    if (/where\s+\w+\(\w+\)/i.test(query) || /where\s+year\(\w+\)/i.test(query) || /where\s+lower\(\w+\)/i.test(query)) {
      optimizations.push(
        `### 3. SARGable WHERE Clauses\n` +
        `**Why:** Functions wrapping columns in filters (e.g., \`LOWER(email) = 'abc'\`) disable index seeks. Convert functions to work on the input literal instead.\n` +
        `**Example Rewrite:**\n` +
        `*   Change \`WHERE LOWER(email) = 'abc'\` to \`WHERE email = 'abc'\` (if case-insensitive collation or using a case-insensitive CITEXT field).\n` +
        `*   Change \`WHERE YEAR(created_at) = 2026\` to \`WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'\`.\n`
      );
    }

    // Subquery vs JOIN optimization
    if (/in\s*\(\s*select/i.test(query)) {
      optimizations.push(
        `### 4. Replace IN Subquery with JOIN / EXISTS\n` +
        `**Why:** Database engines often evaluate IN subqueries as independent nested loops. JOINs can be optimized using Hash Joins or Merge Joins.\n` +
        `**Example Rewrite:**\n\`\`\`sql\n-- Before\nSELECT * FROM orders WHERE user_id IN (SELECT id FROM users WHERE status = 'ACTIVE');\n-- After\nSELECT o.* FROM orders o JOIN users u ON o.user_id = u.id WHERE u.status = 'ACTIVE';\n\`\`\``
      );
    }

    if (optimizations.length === 0) {
      optimizations.push(
        `### General Optimization Tips\n` +
        `1. **Indexes:** Ensure columns used in JOIN and WHERE conditions are properly indexed.\n` +
        `2. **Explain:** Run \`EXPLAIN ANALYZE\` (PostgreSQL) or \`EXPLAIN FORMAT=JSON\` (MySQL) to inspect real execution plans.\n` +
        `3. **Types:** Check that join column data types match exactly to avoid implicit type casting.`
      );
    }

    const responseText = [
      `# Query Optimizer Report (${dialect.toUpperCase()})`,
      `## Proposed Rewrite Recommendation`,
      `\`\`\`sql\n${optimizedQuery}\n\`\`\``,
      `## Detailed Recommendations`,
      optimizations.join('\n\n---\n\n')
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
