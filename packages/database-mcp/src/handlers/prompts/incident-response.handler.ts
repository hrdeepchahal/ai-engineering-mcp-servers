import { IPromptHandler, PromptDefinition, GetPromptResult } from '../prompt-handler.interface.js';
import { INCIDENT_RUNBOOK } from '../../knowledge/connection-patterns.js';

export class IncidentResponsePromptHandler implements IPromptHandler {
  readonly definition: PromptDefinition = {
    name: 'incident-response',
    description: 'Structured triage helper for production database incidents (CPU spike, OOM, connection leaks, lock wait timeouts).',
    arguments: [
      {
        name: 'incidentDescription',
        description: 'Describe the active production incident',
        required: true
      }
    ]
  };

  handle(args: Record<string, string | undefined>): GetPromptResult {
    const desc = args.incidentDescription || '';
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `An active production database incident is occurring:\n> ${desc}\n\nYou are a Senior DBA on-call. Follow this incident response structure:\n\n${INCIDENT_RUNBOOK.join('\n')}\n\nFormulate a step-by-step diagnostic plan, quick mitigation steps (to restore service immediately), and long-term prevention rules.`
          }
        }
      ]
    };
  }
}
