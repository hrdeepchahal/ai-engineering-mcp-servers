import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class NestjsRepositoryReviewerToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'nestjs_repository_reviewer',
    description: 'Audits NestJS repository or service code for N+1 queries, missing transactions, raw SQL injection, and database anti-patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'The TypeScript NestJS service/repository code'
        }
      },
      required: ['code']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const code = args.code as string;

    const issues: string[] = [];
    let severity = 'OK';

    // 1. Check for N+1 loop calls (await in map / for loops)
    if (/(for\s*\(|map\s*\().*await/i.test(code)) {
      issues.push(
        `### 🔴 N+1 Query Loop Pattern\n` +
        `**Risk:** Executing asynchronous database queries inside loops (\`for\` or \`map\`) causes N+1 query loops. For 100 records, this runs 101 DB calls.\n` +
        `**Fix:** Eager load the relation using Sequelize \`include\`, TypeORM \`relations\`, or Prisma \`include\`. Or batch key lookups and map in memory.`
      );
      severity = 'CRITICAL';
    }

    // 2. Check for new PrismaClient()
    if (/new\s+PrismaClient\s*\(/i.test(code)) {
      issues.push(
        `### 🔴 per-Request/per-Method PrismaClient Instantiation\n` +
        `**Risk:** Each \`new PrismaClient()\` instance initializes its own database connection pool. In a multi-user environment, this causes immediate pool/connection exhaustion.\n` +
        `**Fix:** Use a single, injected global \`PrismaService\` singleton.`
      );
      severity = 'CRITICAL';
    }

    // 3. Unawaited queries in transaction blocks
    if (/transaction.*\(.*=>.*\{[^}]*[^await]\s*\w+\.(?:create|update|delete|save|query)\(/is.test(code)) {
      issues.push(
        `### ⚠️ Unawaited Query in Transaction\n` +
        `**Risk:** Database queries executed inside a transaction callback block that are NOT awaited will not complete before the transaction commits or rolls back, resulting in orphaned queries or lost updates.\n` +
        `**Fix:** Ensure every DB operation in a transaction is prefixed with \`await\`.`
      );
      if (severity !== 'CRITICAL') severity = 'HIGH';
    }

    // 4. SQL Injection in raw queries
    if (/(?:query|execute)\s*\(\s*[\`\"\'\w]*\s*\$\{/i.test(code)) {
      issues.push(
        `### 🚨 String Interpolation in Raw Query\n` +
        `**Risk:** Injecting dynamic variables directly into raw query strings (e.g. \`\${userId}\`) creates a SQL Injection vulnerability.\n` +
        `**Fix:** Use bound parameter placeholders (e.g. \`?\` or \`$1\`) and pass parameters in the arguments list.`
      );
      severity = 'CRITICAL';
    }

    // 5. External I/O inside transaction blocks
    if (/transaction.*\(.*=>.*\{[^}]*(?:axios|http|fetch|stripe)/is.test(code)) {
      issues.push(
        `### 🔴 Network Request inside Transaction Boundary\n` +
        `**Risk:** Placing stripe payments or external API calls inside database transactions keeps row locks and connection slots open for the duration of the HTTP roundtrip, risking connection pool starvation.\n` +
        `**Fix:** Complete all external requests and computations BEFORE opening the transaction. Keep transactions write-only.`
      );
      if (severity === 'OK') severity = 'HIGH';
    }

    if (issues.length === 0) {
      issues.push(`### 🎉 Code Looks Clean!\nNo database anti-patterns or connection leaks detected in this NestJS service.`);
    }

    const responseText = [
      `# NestJS Repository Review Report`,
      `## Overall Status: **${severity}**`,
      `## Detailed Analysis Findings`,
      issues.join('\n\n---\n\n')
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
