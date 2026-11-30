import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class SchemaReviewToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'schema_review',
    description: 'Reviews a DDL schema for design violations, missing indexes, and performance issues.',
    inputSchema: {
      type: 'object',
      properties: {
        schema: {
          type: 'string',
          description: 'The DDL schema to review'
        },
        dialect: {
          type: 'string',
          enum: ['mysql', 'postgres'],
          description: 'The target database dialect'
        }
      },
      required: ['schema', 'dialect']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const schema = args.schema as string;
    const dialect = args.dialect as 'mysql' | 'postgres';

    const findings: string[] = [];
    let score = 100;

    // Split schema into table blocks roughly
    const tables = schema.split(/create\s+table/i).filter(Boolean);

    for (const table of tables) {
      const firstLine = table.trim().split('\n')[0];
      const tableNameMatch = firstLine.match(/([a-zA-Z0-9_]+)/);
      const tableName = tableNameMatch ? tableNameMatch[1] : 'unknown_table';

      // 1. Missing Primary Key
      if (!/primary\s+key/i.test(table)) {
        findings.push(
          `### 🔴 Table \`${tableName}\` is missing a PRIMARY KEY\n` +
          `**Severity:** CRITICAL\n` +
          `**Risk:** Lacks clustered index, degraded update/delete speed, breaks replication.\n` +
          `**Fix:** Add \`id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY\` (MySQL) or \`id UUID PRIMARY KEY DEFAULT gen_random_uuid()\` (Postgres).`
        );
        score -= 20;
      }

      // 2. Missing timestamps
      if (!/created_at/i.test(table)) {
        findings.push(
          `### ⚠️ Table \`${tableName}\` is missing \`created_at\` audit timestamp\n` +
          `**Severity:** MEDIUM\n` +
          `**Risk:** Inability to track record creation time or run incremental syncs.\n` +
          `**Fix:** Add \`created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\`.`
        );
        score -= 5;
      }

      // 3. Foreign Key without explicit indexes (especially in Postgres)
      if (dialect === 'postgres' && /references/i.test(table)) {
        // Find referenced tables or columns
        const fkMatches = table.matchAll(/(\w+)\s+(?:uuid|bigint|int)[^,]*references\s+(\w+)\s*\((\w+)\)/ig);
        for (const match of fkMatches) {
          const colName = match[1];
          const refTable = match[2];
          // Check if there is a CREATE INDEX statement for this column in the schema
          const indexRegex = new RegExp(`create\\s+index\\s+\\w+\\s+on\\s+${tableName}\\s*\\([^\\)]*${colName}[^\\)]*\\)`, 'i');
          if (!indexRegex.test(schema)) {
            findings.push(
              `### 🔴 Table \`${tableName}\` has Foreign Key \`${colName}\` referencing \`${refTable}\` without an index\n` +
              `**Severity:** HIGH (PostgreSQL Specific)\n` +
              `**Risk:** PostgreSQL does not auto-create indexes on foreign keys. Joins or cascades will trigger full table scans.\n` +
              `**Fix:** Add \`CREATE INDEX idx_${tableName}_${colName} ON ${tableName}(${colName});\``
            );
            score -= 10;
          }
        }
      }

      // 4. Using ENUM for potentially extensible statuses
      if (/enum\s*\(/i.test(table)) {
        findings.push(
          `### 🟡 Table \`${tableName}\` uses ENUM columns\n` +
          `**Severity:** LOW/MEDIUM\n` +
          `**Risk:** Altering ENUMs requires full table lock/copy on older engines or migration friction.\n` +
          `**Fix:** Consider using \`VARCHAR\` with checking logic in code or a separate lookup table.`
        );
        score -= 3;
      }

      // 5. Storing JSON as TEXT
      if (/text/i.test(table) && /json/i.test(table)) {
        findings.push(
          `### ⚠️ Table \`${tableName}\` might be storing JSON in a TEXT column\n` +
          `**Severity:** MEDIUM\n` +
          `**Risk:** No native validation, no JSON key indexing, and slow query speeds.\n` +
          `**Fix:** Use native \`JSON\` (MySQL) or \`JSONB\` (Postgres) column types.`
        );
        score -= 5;
      }
    }

    if (findings.length === 0) {
      findings.push(`### 🎉 Excellent Schema Quality!\nNo violations or anti-patterns detected. Make sure columns are sized correctly.`);
    }

    const responseText = [
      `# Schema Design Review Report (${dialect.toUpperCase()})`,
      `## Quality Score: **${Math.max(0, score)}/100**`,
      `## Review Findings`,
      findings.join('\n\n---\n\n')
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
