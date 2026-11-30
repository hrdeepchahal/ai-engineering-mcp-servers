import { IPromptHandler, PromptDefinition, GetPromptResult } from '../prompt-handler.interface.js';
import { DB_PRO_RULES } from '../../rules/db-rules.js';

export class MigrationPlannerPromptHandler implements IPromptHandler {
  readonly definition: PromptDefinition = {
    name: 'migration-planner',
    description: 'Guided schema migration planning helper, ensuring safe schema deployment under load.',
    arguments: [
      {
        name: 'changeDescription',
        description: 'Describe the desired schema change (e.g. "Add unique user_id to posts")',
        required: true
      }
    ]
  };

  handle(args: Record<string, string | undefined>): GetPromptResult {
    const desc = args.changeDescription || '';
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `${DB_PRO_RULES}\n\nYou are a Senior Database Engineer.\n\nWe need to plan the following schema change:\n"${desc}"\n\nProvide a step-by-step migration execution plan covering:\n1. Lock risk assessment (does this operation lock the table? how long?)\n2. Safe migration steps (e.g. add nullable column -> populate -> add constraint -> drop temp -> rename)\n3. Rollback plans for each step.\n4. Required DDL scripts.`
          }
        }
      ]
    };
  }
}
