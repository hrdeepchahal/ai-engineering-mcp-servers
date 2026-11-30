import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class SuggestIndexesToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'suggest_indexes',
    description: 'Analyzes queries or schemas to suggest optimal index structures (B-tree, composite, covering, partial).',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'SQL query or query list'
        },
        schema: {
          type: 'string',
          description: 'Optional DDL schema definitions'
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

    const indexSuggestions: { sql: string; explanation: string }[] = [];

    // Parse queries to find simple table names, where clauses, join clauses, order by clauses.
    // Since we are pure reasoning, we will extract common patterns using regex.
    const tableMatch = query.match(/(?:from|join|update|into)\s+([a-zA-Z0-9_\.]+)/i);
    const tableName = tableMatch ? tableMatch[1].replace(/['"\`]/g, '') : 'table_name';

    // Look for fields in WHERE clause
    const whereClauseMatch = query.match(/where\s+(.+?)(?:group|order|limit|$)/i);
    const whereFields: string[] = [];
    if (whereClauseMatch) {
      const parts = whereClauseMatch[1].split(/\b(and|or)\b/i);
      for (const part of parts) {
        const fieldMatch = part.match(/([a-zA-Z0-9_\.]+)\s*(=|!=|<|>|like|in|is)/i);
        if (fieldMatch && !['and', 'or'].includes(fieldMatch[1].toLowerCase())) {
          whereFields.push(fieldMatch[1].split('.').pop() || fieldMatch[1]);
        }
      }
    }

    // Look for fields in ORDER BY clause
    const orderByMatch = query.match(/order\s+by\s+([a-zA-Z0-9_\.,\s]+)(?:limit|$)/i);
    const orderByFields: string[] = [];
    if (orderByMatch) {
      const fields = orderByMatch[1].split(',');
      for (const f of fields) {
        const fieldClean = f.trim().split(/\s+/)[0].split('.').pop();
        if (fieldClean) orderByFields.push(fieldClean);
      }
    }

    // Generate B-Tree or Composite Index
    const uniqueWhere = [...new Set(whereFields)].filter(f => !['null', 'true', 'false'].includes(f.toLowerCase()));
    const uniqueOrder = [...new Set(orderByFields)].filter(f => !uniqueWhere.includes(f));

    if (uniqueWhere.length > 0) {
      if (uniqueWhere.length === 1) {
        const field = uniqueWhere[0];
        const idxName = `idx_${tableName}_${field}`;
        indexSuggestions.push({
          sql: `CREATE INDEX ${idxName} ON ${tableName} (${field});`,
          explanation: `B-tree Index on single filter column \`${field}\`. Excellent for accelerating exact matches or range filters on this column.`
        });
      } else {
        const fieldsStr = uniqueWhere.join(', ');
        const idxName = `idx_${tableName}_${uniqueWhere.join('_')}`;
        
        indexSuggestions.push({
          sql: `CREATE INDEX ${idxName} ON ${tableName} (${fieldsStr});`,
          explanation: `Composite Index on columns (${fieldsStr}). Rules applied: Put equality filters first. Put range/inequality filters last.`
        });
      }
    }

    // Suggest Covering Index if there is a query with specific fields select
    const selectMatch = query.match(/select\s+(.+?)\s+from/i);
    if (selectMatch && !selectMatch[1].includes('*') && uniqueWhere.length > 0) {
      const selectFields = selectMatch[1].split(',').map(f => f.trim().split(/\s+/).pop()?.split('.').pop() || f.trim()).filter(f => f && !uniqueWhere.includes(f));
      if (selectFields.length > 0 && selectFields.length <= 3) {
        const idxName = `idx_${tableName}_cov`;
        if (dialect === 'postgres') {
          indexSuggestions.push({
            sql: `CREATE INDEX ${idxName} ON ${tableName} (${uniqueWhere.join(', ')}) INCLUDE (${selectFields.join(', ')});`,
            explanation: `PostgreSQL Covering Index using INCLUDE. Allows Index-Only Scans by storing projected columns (\`${selectFields.join(', ')}\`) in the leaf nodes, avoiding heap fetches.`
          });
        } else {
          indexSuggestions.push({
            sql: `CREATE INDEX ${idxName} ON ${tableName} (${[...uniqueWhere, ...selectFields].join(', ')});`,
            explanation: `MySQL InnoDB Covering Index. Placing select fields (\`${selectFields.join(', ')}\`) as trailing columns in the index itself enables index-only reads.`
          });
        }
      }
    }

    // Suggest Partial Index for soft delete queries
    if (/deleted_at\s+is\s+null/i.test(query) || /is_deleted\s*=\s*false/i.test(query)) {
      const idxName = `idx_${tableName}_active`;
      if (dialect === 'postgres') {
        indexSuggestions.push({
          sql: `CREATE INDEX ${idxName} ON ${tableName} (id) WHERE deleted_at IS NULL;`,
          explanation: `PostgreSQL Partial Index for soft delete. Saves space and index write overhead by only indexing rows that are not soft-deleted.`
        });
      } else {
        indexSuggestions.push({
          sql: `CREATE INDEX ${idxName} ON ${tableName} (deleted_at, id);`,
          explanation: `MySQL soft delete index. In MySQL (lacking true partial indexes), index the soft delete column first, then append unique primary key/search keys.`
        });
      }
    }

    // Suggest FK index for JOIN conditions
    const joinMatch = query.match(/join\s+([a-zA-Z0-9_\.]+)\s+on\s+(.+?)(?:join|where|group|order|limit|$)/i);
    if (joinMatch) {
      const joinedTable = joinMatch[1].replace(/['"\`]/g, '');
      const condition = joinMatch[2];
      const fkMatch = condition.match(/([a-zA-Z0-9_\.]+)\.([a-zA-Z0-9_]+)\s*=\s*([a-zA-Z0-9_\.]+)\.([a-zA-Z0-9_]+)/i);
      if (fkMatch) {
        const table1 = fkMatch[1];
        const col1 = fkMatch[2];
        const table2 = fkMatch[3];
        const col2 = fkMatch[4];

        if (col1.endsWith('_id') || col1 === 'id') {
          const tName = table1.includes('.') ? table1.split('.').pop() : table1;
          const idxName = `idx_${tName}_${col1}`;
          indexSuggestions.push({
            sql: `CREATE INDEX ${idxName} ON ${table1} (${col1});`,
            explanation: `Foreign Key/Join Index to accelerate JOIN relationships. Critical on PostgreSQL since it does not auto-create FK indexes.`
          });
        }
        if (col2.endsWith('_id') || col2 === 'id') {
          const tName = table2.includes('.') ? table2.split('.').pop() : table2;
          const idxName = `idx_${tName}_${col2}`;
          indexSuggestions.push({
            sql: `CREATE INDEX ${idxName} ON ${table2} (${col2});`,
            explanation: `Foreign Key/Join Index to accelerate JOIN relationships. Critical on PostgreSQL since it does not auto-create FK indexes.`
          });
        }
      }
    }

    if (indexSuggestions.length === 0) {
      indexSuggestions.push({
        sql: `-- No index suggestions generated automatically.\n-- Ensure filters inside WHERE clauses have indices.`,
        explanation: 'The query does not contain recognizable patterns or does not filter on fields that would benefit from additional indexes.'
      });
    }

    const outputRows = indexSuggestions.map((s, i) => 
      `### Suggestion ${i + 1}\n` +
      `\`\`\`sql\n${s.sql}\n\`\`\`\n` +
      `**Rationale:** ${s.explanation}`
    ).join('\n\n');

    const responseText = [
      `# Index Design Recommendations (${dialect.toUpperCase()})`,
      `## Suggested SQL Commands`,
      outputRows
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
