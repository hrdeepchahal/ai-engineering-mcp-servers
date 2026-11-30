import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class PrismaSchemaGeneratorToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'prisma_schema_generator',
    description: 'Generates Prisma Schema models from a SQL DDL schema.',
    inputSchema: {
      type: 'object',
      properties: {
        schema: {
          type: 'string',
          description: 'The SQL DDL schema'
        }
      },
      required: ['schema']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const schema = args.schema as string;

    const models: string[] = [];
    const tables = schema.split(/create\s+table/i).filter(Boolean);

    for (const table of tables) {
      const firstLine = table.trim().split('\n')[0];
      const tableNameMatch = firstLine.match(/([a-zA-Z0-9_]+)/);
      if (!tableNameMatch) continue;
      const rawTableName = tableNameMatch[1];
      const modelName = rawTableName.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');

      const fieldsCode: string[] = [];
      const relationCode: string[] = [];

      const lines = table.trim().split('\n');
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(')') || line.startsWith('CONSTRAINT') || line.startsWith('PRIMARY KEY') || line.startsWith('UNIQUE') || line.startsWith('KEY') || line.startsWith('INDEX')) {
          continue;
        }

        // Parse foreign key relations
        const fkMatch = line.match(/([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_()]+)\s+.*references\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)/i);
        if (fkMatch) {
          const colName = fkMatch[1];
          const targetTable = fkMatch[3];
          const targetModel = targetTable.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');
          const isNullable = !/not\s+null/i.test(line);

          fieldsCode.push(`  ${colName} ${colName.toLowerCase().includes('uuid') ? 'String' : 'Int'}${isNullable ? '?' : ''}`);
          relationCode.push(`  ${colName.replace(/_id$/i, '')} ${targetModel} @relation(fields: [${colName}], references: [id])`);
          continue;
        }

        // Parse regular columns
        const colMatch = line.match(/^([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_()]+)/i);
        if (colMatch) {
          const name = colMatch[1];
          const type = colMatch[2].toLowerCase();
          const isPk = /primary\s+key/i.test(line);
          const isNullable = !/not\s+null/i.test(line) && !isPk;

          let prismaType = 'String';
          let decorators = '';

          if (isPk) {
            decorators += ' @id';
            if (type.includes('uuid')) {
              decorators += ' @default(uuid())';
            } else if (type.includes('int')) {
              decorators += ' @default(autoincrement())';
            }
          }

          if (type.includes('int')) {
            prismaType = 'Int';
          } else if (type.includes('decimal') || type.includes('float') || type.includes('numeric')) {
            prismaType = 'Float';
          } else if (type.includes('bool') || type.includes('tinyint(1)')) {
            prismaType = 'Boolean';
          } else if (type.includes('date') || type.includes('timestamp')) {
            prismaType = 'DateTime';
            if (/default\s+current_timestamp/i.test(line)) {
              decorators += ' @default(now())';
            }
            if (/on\s+update/i.test(line)) {
              decorators += ' @updatedAt';
            }
          } else if (type.includes('json')) {
            prismaType = 'Json';
          }

          const camelName = name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
          fieldsCode.push(`  ${camelName} ${prismaType}${isNullable ? '?' : ''}${decorators}`);
        }
      }

      const modelBlock = [
        `model ${modelName} {`,
        fieldsCode.join('\n'),
        relationCode.length > 0 ? relationCode.join('\n') : '',
        `  @@map("${rawTableName}")`,
        `}`
      ].filter(Boolean).join('\n');

      models.push(modelBlock);
    }

    const responseText = [
      `# Generated Prisma Schema Models`,
      `Add these models directly to your \`schema.prisma\` file.`,
      `\`\`\`prisma\n${models.join('\n\n')}\n\`\`\``
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
