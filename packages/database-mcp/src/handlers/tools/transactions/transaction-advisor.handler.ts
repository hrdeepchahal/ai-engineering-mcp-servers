import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class TransactionAdvisorToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'transaction_advisor',
    description: 'Advises on transaction boundaries, isolation levels, locking, and rollback strategies for a business workflow.',
    inputSchema: {
      type: 'object',
      properties: {
        workflow: {
          type: 'string',
          description: 'A description of the business workflow (e.g. "Create order and update inventory")'
        }
      },
      required: ['workflow']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const workflow = args.workflow as string;

    const responseText = [
      `# Transaction & Concurrency Advisory Report`,
      `## Workflow Analyzed`,
      `> ${workflow}`,
      `## 1. Transaction Boundaries`,
      `*   **Start Boundary:** Immediately before any database writes or pessimistic reads begin.`,
      `*   **End Boundary (Commit):** Immediately after all writes verify and succeed, before any external success HTTP responses are fired.`,
      `*   **Rollback Boundary:** Any exception/error thrown within the block must trigger immediate rollback.`,
      `> ⚠️ **CRITICAL WARN:** Do NOT place stripe payment calls, email notifications, or external integrations inside the database transaction. They hold connection slots open and cannot be rolled back easily.`,
      `## 2. Isolation Level Recommendation`,
      `*   **Recommended Level:** \`READ COMMITTED\` (Default for PostgreSQL & MySQL).`,
      `*   **Why:** Prevents dirty reads, allows high concurrency, and mitigates deadlocks.`,
      `*   **If Inventory Checking / Counter Decrementing is required:** Use pessimistic locking (\`SELECT ... FOR UPDATE\`) inside \`READ COMMITTED\` rather than escalating global isolation to \`REPEATABLE READ\` or \`SERIALIZABLE\`.`,
      `## 3. Locking Strategy`,
      `*   If updating inventory: \`SELECT quantity FROM inventory WHERE product_id = ? FOR UPDATE;\``,
      `*   If order creation: No locks required (appends only), but enforce unique constraint on \`idempotency_key\`.`,
      `## 4. Rollback and Recovery Plan`,
      `*   **Local Rollback:** Standard database transaction rollback.`,
      `*   **Distributed Rollback (If multi-service):** Use the **Saga Pattern** with compensating actions. If service 2 (Inventory) fails, call compensating endpoint to cancel service 1 (Order).`,
      `*   **Reliable Events:** Write event payload to an \`outbox\` table in the same transaction to guarantee reliable event delivery to message queues (Transactional Outbox Pattern).`
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
