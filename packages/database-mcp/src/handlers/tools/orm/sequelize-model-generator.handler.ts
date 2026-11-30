import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class SequelizeModelGeneratorToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'sequelize_model_generator',
    description: 'Generates Sequelize model definitions (TypeScript, optionally using sequelize-typescript decorators) from a SQL DDL schema.',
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

      const columnsCode: string[] = [];
      const associationsCode: string[] = [];
      const imports = new Set<string>(['Table', 'Column', 'Model', 'PrimaryKey', 'DataType']);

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
          const targetClass = targetTable.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');
          imports.add('ForeignKey');
          imports.add('BelongsTo');
          columnsCode.push(
            `  @ForeignKey(() => ${targetClass})\n` +
            `  @Column(DataType.${colName.toLowerCase().includes('uuid') ? 'UUID' : 'INTEGER'})\n` +
            `  ${colName}: ${colName.toLowerCase().includes('uuid') ? 'string' : 'number'};`
          );
          associationsCode.push(
            `  @BelongsTo(() => ${targetClass})\n` +
            `  ${colName.replace(/_id$/i, '')}: ${targetClass};`
          );
          continue;
        }

        // Parse regular columns
        const colMatch = line.match(/^([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_()]+)/i);
        if (colMatch) {
          const name = colMatch[1];
          const type = colMatch[2].toLowerCase();

          if (/primary\s+key/i.test(line)) {
            let pType = 'INTEGER';
            let tsType = 'number';
            if (type.includes('uuid')) {
              pType = 'UUID';
              tsType = 'string';
              if (/default/i.test(line)) {
                imports.add('Default');
              }
            } else {
              imports.add('AutoIncrement');
            }

            const primaryDecorators = [
              '  @PrimaryKey',
              type.includes('uuid') && /default/i.test(line) ? `  @Default(DataType.UUIDV4)` : '',
              !type.includes('uuid') ? '  @AutoIncrement' : '',
              `  @Column(DataType.${pType})`
            ].filter(Boolean).join('\n');

            columnsCode.push(`${primaryDecorators}\n  id: ${tsType};`);
          } else if (/created_at/i.test(line) || /updated_at/i.test(line) || /deleted_at/i.test(line)) {
            // Managed by Sequelize automatically if timestamps: true / paranoid: true
            continue;
          } else {
            let seqType = 'STRING';
            let tsType = 'string';
            if (type.includes('int')) {
              seqType = 'INTEGER';
              tsType = 'number';
            } else if (type.includes('decimal') || type.includes('float') || type.includes('numeric')) {
              seqType = 'DECIMAL';
              tsType = 'number';
            } else if (type.includes('bool') || type.includes('tinyint(1)')) {
              seqType = 'BOOLEAN';
              tsType = 'boolean';
            } else if (type.includes('date') || type.includes('timestamp')) {
              seqType = 'DATE';
              tsType = 'Date';
            } else if (type.includes('json')) {
              seqType = 'JSON';
              tsType = 'any';
            }

            const camelName = name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
            columnsCode.push(`  @Column({\n    type: DataType.${seqType},\n    allowNull: ${!/not\s+null/i.test(line)}\n  })\n  ${camelName}: ${tsType};`);
          }
        }
      }

      const hasSoftDelete = /deleted_at/i.test(table);

      const modelCode = [
        `import { ${[...imports].sort().join(', ')} } from "sequelize-typescript";`,
        ``,
        `@Table({\n  tableName: "${rawTableName}",\n  timestamps: true,\n  paranoid: ${hasSoftDelete},\n  underscored: true\n})`,
        `export class ${modelName} extends Model {`,
        columnsCode.join('\n\n'),
        associationsCode.length > 0 ? '\n' + associationsCode.join('\n\n') : '',
        `}`
      ].join('\n');

      models.push(modelCode);
    }

    const responseText = [
      `# Generated Sequelize TypeScript Models`,
      models.map((m, i) => `## Model ${i + 1}\n\`\`\`typescript\n${m}\n\`\`\``).join('\n\n')
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
