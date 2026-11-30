import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class ErdGeneratorToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'erd_generator',
    description: 'Generates a Mermaid ER diagram from SQL schema DDL or a list of tables.',
    inputSchema: {
      type: 'object',
      properties: {
        schema: {
          type: 'string',
          description: 'The DDL schema to generate the ERD from'
        }
      },
      required: ['schema']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const schema = args.schema as string;

    const erdRelations: string[] = [];
    const erdEntities: string[] = [];

    // Simple parsing of tables and FK relationships
    const createTableBlocks = schema.split(/create\s+table/i).filter(Boolean);

    for (const block of createTableBlocks) {
      const lines = block.trim().split('\n');
      const tableNameMatch = lines[0].match(/([a-zA-Z0-9_]+)/);
      if (!tableNameMatch) continue;
      const tableName = tableNameMatch[1];

      const columns: string[] = [];
      
      // Parse columns
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(')') || line.startsWith('CONSTRAINT') || line.startsWith('FOREIGN KEY') || line.startsWith('PRIMARY KEY') || line.startsWith('UNIQUE') || line.startsWith('KEY') || line.startsWith('INDEX')) {
          // Parse FK relations from constraints
          const fkConstraintMatch = line.match(/foreign\s+key\s*\(([^)]+)\)\s*references\s*([a-zA-Z0-9_]+)\s*\(([^)]+)\)/i);
          if (fkConstraintMatch) {
            const fromCol = fkConstraintMatch[1].trim();
            const toTable = fkConstraintMatch[2].trim();
            erdRelations.push(`    ${toTable} ||--o{ ${tableName} : "references (via ${fromCol})"`);
          }
          continue;
        }

        // Inline reference syntax: col_id UUID REFERENCES other_table(id)
        const inlineRefMatch = line.match(/([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_()]+)\s+.*references\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)/i);
        if (inlineRefMatch) {
          const colName = inlineRefMatch[1];
          const toTable = inlineRefMatch[3];
          erdRelations.push(`    ${toTable} ||--o{ ${tableName} : "references (via ${colName})"`);
        }

        // Parse regular columns
        const colMatch = line.match(/^([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_()]+)/i);
        if (colMatch) {
          const name = colMatch[1];
          const type = colMatch[2];
          const isPk = /primary\s+key/i.test(line);
          columns.push(`        ${type} ${name} ${isPk ? 'PK' : ''}`);
        }
      }

      erdEntities.push(
        `    ${tableName} {\n` +
        columns.join('\n') +
        `\n    }`
      );
    }

    const mermaid = [
      'erDiagram',
      erdEntities.join('\n\n'),
      erdRelations.join('\n')
    ].join('\n');

    const responseText = [
      '# Generated Entity Relationship Diagram (ERD)',
      'Copy the Mermaid block below to embed the diagram in markdown files or preview in GitHub/Mermaid live editors.',
      '```mermaid',
      mermaid,
      '```'
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
