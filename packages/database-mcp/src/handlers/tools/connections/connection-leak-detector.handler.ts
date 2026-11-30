import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';
import { CONNECTION_LEAK_PATTERNS } from '../../../knowledge/connection-patterns.js';

export class ConnectionLeakDetectorToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'connection_leak_detector',
    description: 'Audits application code to detect potential database connection leaks and long-running locking patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'The typescript/javascript code to analyze'
        }
      },
      required: ['code']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const code = args.code as string;

    const detectedLeaks: string[] = [];
    let leakCount = 0;

    for (const pattern of CONNECTION_LEAK_PATTERNS) {
      // Create simple regex to detect leaks
      let isMatched = false;
      if (pattern.name.includes('PrismaClient') && /new\s+PrismaClient\s*\(/i.test(code)) {
        isMatched = true;
      } else if (pattern.name.includes('Unawaited Query') && /transaction.*\(.*=>.*\{[^}]*[^await]\s*\w+\.(?:create|update|delete|save|query)\(/is.test(code)) {
        isMatched = true;
      } else if (pattern.name.includes('Rollback') && /beginTransaction/i.test(code) && !/rollback/i.test(code)) {
        isMatched = true;
      } else if (pattern.name.includes('HTTP') && /transaction.*\(.*=>.*\{[^}]*(?:axios|http|fetch|stripe)/is.test(code)) {
        isMatched = true;
      }

      if (isMatched) {
        leakCount++;
        detectedLeaks.push(
          `### [Leak ${leakCount}] ${pattern.name} (${pattern.type})\n` +
          `**Problem:** ${pattern.description}\n` +
          `**Unsafe Code Pattern:**\n\`\`\`typescript\n${pattern.example}\n\`\`\`\n` +
          `**Recommended Fix:**\n\`\`\`typescript\n${pattern.fix}\n\`\`\``
        );
      }
    }

    // Check for raw connection release leaks (getConnection without release)
    if (/getConnection\s*\(/i.test(code) && !/release\s*\(/i.test(code)) {
      leakCount++;
      detectedLeaks.push(
        `### [Leak ${leakCount}] Missing Connection Release\n` +
        `**Problem:** Acquiring a raw connection from a pool (e.g. \`pool.getConnection()\`) without calling \`connection.release()\` in a \`finally\` block holds a connection slot open indefinitely.\n` +
        `**Recommended Fix:** Wrap in \`try/catch/finally\` and release the connection:\n` +
        `\`\`\`typescript\ntry {\n  const conn = await pool.getConnection();\n  // ...\n} finally {\n  if (conn) conn.release();\n}\n\`\`\``
      );
    }

    const summary = leakCount === 0
      ? `## Audit Summary\n🎉 No database connection leaks detected. Application connection lifecycle looks clean.`
      : `## Audit Summary\n🚨 Detected ${leakCount} potential database connection leaks/risk areas.`;

    const responseText = [
      `# Database Connection Leak Audit Report`,
      summary,
      detectedLeaks.length > 0 ? detectedLeaks.join('\n---\n') : ''
    ].filter(Boolean).join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
