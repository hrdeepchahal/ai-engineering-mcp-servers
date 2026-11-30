import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class GenerateMigrationToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'generate_migration',
    description: 'Generates database migration code for TypeORM, Prisma, Sequelize, or raw SQL based on description.',
    inputSchema: {
      type: 'object',
      properties: {
        description: {
          type: 'string',
          description: 'The migration description (e.g. "Add phone_number to users")'
        },
        orm: {
          type: 'string',
          enum: ['typeorm', 'prisma', 'sequelize', 'sql'],
          description: 'The target ORM/migration tool'
        },
        currentSchema: {
          type: 'string',
          description: 'Optional current schema DDL'
        }
      },
      required: ['description', 'orm']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const description = args.description as string;
    const orm = args.orm as 'typeorm' | 'prisma' | 'sequelize' | 'sql';

    let code = '';
    let explanation = '';

    // Simple parsing of migrate descriptions (e.g., "Add column name type to table")
    const addColumnMatch = description.match(/add\s+(\w+)\s+(?:column\s+)?(\w+)\s+(?:to\s+)?(\w+)/i);
    const createTableMatch = description.match(/create\s+(?:table\s+)?(\w+)/i);

    const colName = addColumnMatch ? addColumnMatch[1] : 'new_column';
    const colType = addColumnMatch ? addColumnMatch[2] : 'VARCHAR(255)';
    const tableName = addColumnMatch ? addColumnMatch[3] : (createTableMatch ? createTableMatch[1] : 'table_name');

    const dbType = colType.toUpperCase().includes('INT') ? 'integer' : 'string';
    const timestampStr = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);

    if (orm === 'sql') {
      if (addColumnMatch) {
        code = `ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colType.toUpperCase()};`;
      } else if (createTableMatch) {
        code = `CREATE TABLE ${tableName} (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;
      } else {
        code = `-- Custom SQL Migration for: ${description}\nALTER TABLE users ADD COLUMN phone_number VARCHAR(20);`;
      }
      explanation = 'Raw SQL script. Can be run in psql/mysql CLI directly or using any raw migration tool.';
    } else if (orm === 'typeorm') {
      if (addColumnMatch) {
        code = `import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class Add${colName.charAt(0).toUpperCase() + colName.slice(1)}To${tableName.charAt(0).toUpperCase() + tableName.slice(1)}${timestampStr} implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "${tableName}",
            new TableColumn({
                name: "${colName}",
                type: "${colType.toLowerCase().includes('int') ? 'int' : 'varchar'}",
                isNullable: true,
            })
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("${tableName}", "${colName}");
    }
}`;
      } else {
        code = `import { MigrationInterface, QueryRunner } from "typeorm";

export class CustomMigration${timestampStr} implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(\`ALTER TABLE users ADD COLUMN phone_number VARCHAR(20)\`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(\`ALTER TABLE users DROP COLUMN phone_number\`);
    }
}`;
      }
      explanation = 'TypeORM TypeScript migration class. Run via `npx typeorm migration:run`.';
    } else if (orm === 'sequelize') {
      if (addColumnMatch) {
        code = `'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('${tableName}', '${colName}', {
      type: Sequelize.${dbType === 'integer' ? 'INTEGER' : 'STRING'},
      allowNull: true
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('${tableName}', '${colName}');
  }
};`;
      } else {
        code = `'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('users', 'phone_number', {
      type: Sequelize.STRING
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('users', 'phone_number');
  }
};`;
      }
      explanation = 'Sequelize JavaScript migration file. Run via `npx sequelize-cli db:migrate`.';
    } else if (orm === 'prisma') {
      if (addColumnMatch) {
        code = `// Update your schema.prisma file:
model ${tableName.charAt(0).toUpperCase() + tableName.slice(1)} {
  // ... existing fields ...
  ${colName} ${dbType === 'integer' ? 'Int?' : 'String?'}
}

// Then run in CLI:
npx prisma migrate dev --name add_${colName}_to_${tableName}`;
      } else {
        code = `// Update schema.prisma and run:
npx prisma migrate dev --name custom_migration`;
      }
      explanation = 'Prisma schema change. Apply the model changes to `schema.prisma` first, then run migrations.';
    }

    const responseText = [
      `# Generated Migration Code (${orm.toUpperCase()})`,
      `**Migration Goal:** ${description}`,
      `**Usage:** ${explanation}`,
      `\`\`\`typescript\n${code}\n\`\`\``
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
