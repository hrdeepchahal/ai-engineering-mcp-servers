import { IPromptHandler, PromptDefinition, GetPromptResult } from '../prompt-handler.interface.js';
import { DB_PRO_RULES } from '../../rules/db-rules.js';

export class SchemaDesignPromptHandler implements IPromptHandler {
  readonly definition: PromptDefinition = {
    name: 'schema-design',
    description: 'Guided session for database schema design, applying DB_PRO rules and patterns.',
    arguments: [
      {
        name: 'requirements',
        description: 'Natural language description of requirements',
        required: true
      }
    ]
  };

  handle(args: Record<string, string | undefined>): GetPromptResult {
    const requirements = args.requirements || '';
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `${DB_PRO_RULES}\n\nYou are now operating as a Senior DBA and Database Architect.\n\nPlease design a schema for the following requirements:\n"${requirements}"\n\nEnsure your design conforms to the master rules (e.g. primary keys on all tables, foreign key indexes, audit timestamps, soft deletes with partial indexing where appropriate). Show the DDL, ERD (Mermaid), and a detailed explanation of design choices.`
          }
        }
      ]
    };
  }
}
