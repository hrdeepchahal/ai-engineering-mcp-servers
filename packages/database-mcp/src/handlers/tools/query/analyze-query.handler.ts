import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';
import { ANTI_PATTERNS } from '../../../knowledge/anti-patterns.js';

export class AnalyzeQueryToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'analyze_query',
    description: 'Analyzes a SQL query for potential performance issues and anti-patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The SQL query to analyze'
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
    const dialect = args.dialect as 'mysql' | 'postgres';

    const findings: string[] = [];
    let issueCount = 0;

    for (const pattern of ANTI_PATTERNS) {
      if (!pattern.detection) continue;
      
      // Simple regex checks for tool analysis
      try {
        const regex = new RegExp(pattern.detection, 'i');
        if (regex.test(query)) {
          issueCount++;
          findings.push(
            `### [${pattern.id}] ${pattern.severity}: ${pattern.name}\n` +
            `**Problem:** ${pattern.description}\n` +
            `**Recommended Fix:** ${pattern.fix}\n` +
            (pattern.example ? `**Example:**\n\`\`\`sql\n${pattern.example}\n\`\`\`\n` : '')
          );
        }
      } catch (err) {
        // Safe check for invalid regex patterns
      }
    }

    // Dialect-specific findings
    if (dialect === 'mysql' && /deleted_at/i.test(query) && !/force index/i.test(query)) {
      findings.push(
        `### MySQL Specific Recommendation\n` +
        `**Note:** Ensure you have an index on \`deleted_at\` column for soft-delete queries. ` +
        `In MySQL, if the table is write-heavy, consider using a composite index with the primary query columns.`
      );
    }

    if (dialect === 'postgres' && /deleted_at\s+is\s+null/i.test(query)) {
      findings.push(
        `### PostgreSQL Specific Recommendation\n` +
        `**Note:** Use a partial index for soft deletes:\n` +
        `\`\`\`sql\nCREATE INDEX idx_active_table ON table_name (id) WHERE deleted_at IS NULL;\n\`\`\``
      );
    }

    const summary = issueCount === 0 
      ? `## Analysis Summary\n🎉 No major query anti-patterns detected. Make sure to verify index usage with EXPLAIN.`
      : `## Analysis Summary\n⚠️ Detected ${issueCount} potential performance issues/anti-patterns.`;

    const responseText = [
      `# SQL Query Analysis Report (${dialect.toUpperCase()})`,
      summary,
      findings.length > 0 ? findings.join('\n---\n') : ''
    ].filter(Boolean).join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
