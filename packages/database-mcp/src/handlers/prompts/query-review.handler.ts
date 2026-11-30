import { IPromptHandler, PromptDefinition, GetPromptResult } from '../prompt-handler.interface.js';
import { DB_PRO_RULES } from '../../rules/db-rules.js';

export class QueryReviewPromptHandler implements IPromptHandler {
  readonly definition: PromptDefinition = {
    name: 'query-review',
    description: 'Guided session to optimize a database query.',
    arguments: [
      {
        name: 'query',
        description: 'The SQL query to review',
        required: true
      }
    ]
  };

  handle(args: Record<string, string | undefined>): GetPromptResult {
    const query = args.query || '';
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `${DB_PRO_RULES}\n\nYou are now operating as a Senior DBA and Performance Engineer.\n\nPlease review and optimize this SQL query:\n\`\`\`sql\n${query}\n\`\`\`\n\nWalk me through:\n1. Potential anti-patterns detected.\n2. Suggested index designs.\n3. Proposed SQL rewrites (e.g. deferred join, exists instead of count) with explanation.`
          }
        }
      ]
    };
  }
}
