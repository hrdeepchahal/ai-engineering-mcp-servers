import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class TypeormEntityGeneratorToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'typeorm_entity_generator',
    description: 'Generates TypeORM entity files (TypeScript) from a SQL DDL schema.',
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

    const entities: string[] = [];
    const tables = schema.split(/create\s+table/i).filter(Boolean);

    for (const table of tables) {
      const firstLine = table.trim().split('\n')[0];
      const tableNameMatch = firstLine.match(/([a-zA-Z0-9_]+)/);
      if (!tableNameMatch) continue;
      const rawTableName = tableNameMatch[1];
      const className = rawTableName.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');

      const columnsCode: string[] = [];
      const relationsCode: string[] = [];
      const imports = new Set<string>(['Entity', 'PrimaryGeneratedColumn', 'Column']);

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
          imports.add('ManyToOne');
          imports.add('JoinColumn');
          relationsCode.push(
            `  @ManyToOne(() => ${targetClass})\n` +
            `  @JoinColumn({ name: "${colName}" })\n` +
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
            if (type.includes('uuid')) {
              columnsCode.push(`  @PrimaryGeneratedColumn("uuid")\n  id: string;`);
            } else {
              columnsCode.push(`  @PrimaryGeneratedColumn("increment")\n  id: number;`);
            }
          } else if (/created_at/i.test(line)) {
            imports.add('CreateDateColumn');
            columnsCode.push(`  @CreateDateColumn({ name: "created_at" })\n  createdAt: Date;`);
          } else if (/updated_at/i.test(line)) {
            imports.add('UpdateDateColumn');
            columnsCode.push(`  @UpdateDateColumn({ name: "updated_at" })\n  updatedAt: Date;`);
          } else if (/deleted_at/i.test(line)) {
            imports.add('DeleteDateColumn');
            columnsCode.push(`  @DeleteDateColumn({ name: "deleted_at" })\n  deletedAt: Date;`);
          } else {
            let tsType = 'string';
            if (type.includes('int') || type.includes('decimal') || type.includes('float') || type.includes('numeric')) {
              tsType = 'number';
            } else if (type.includes('bool') || type.includes('tinyint(1)')) {
              tsType = 'boolean';
            } else if (type.includes('date') || type.includes('timestamp')) {
              tsType = 'Date';
            } else if (type.includes('json')) {
              tsType = 'any';
            }

            const camelName = name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
            columnsCode.push(`  @Column({ name: "${name}", nullable: ${!/not\s+null/i.test(line)} })\n  ${camelName}: ${tsType};`);
          }
        }
      }

      const entityCode = [
        `import { ${[...imports].sort().join(', ')} } from "typeorm";`,
        ``,
        `@Entity("${rawTableName}")`,
        `export class ${className} {`,
        columnsCode.join('\n\n'),
        relationsCode.length > 0 ? '\n' + relationsCode.join('\n\n') : '',
        `}`
      ].join('\n');

      entities.push(entityCode);
    }

    const responseText = [
      `# Generated TypeORM Entity Classes`,
      entities.map((e, i) => `## Entity ${i + 1}\n\`\`\`typescript\n${e}\n\`\`\``).join('\n\n')
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
