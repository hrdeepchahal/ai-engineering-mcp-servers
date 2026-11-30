import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';

export class SecurityReviewToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'security_review',
    description: 'Reviews SQL schemas and query patterns for security vulnerabilities and data compliance issues.',
    inputSchema: {
      type: 'object',
      properties: {
        schema: {
          type: 'string',
          description: 'The DDL schema to review'
        },
        queries: {
          type: 'string',
          description: 'Optional query snippets or code segments to review'
        }
      },
      required: ['schema']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const schema = args.schema as string;
    const queries = args.queries as string | undefined;

    const findings: string[] = [];
    let score = 100;

    // Check for clear PII columns without encryption notes or comment masks
    const piiFields = ['password', 'ssn', 'social_security', 'credit_card', 'card_number', 'cvv', 'birth_date', 'dob', 'token', 'secret'];
    for (const field of piiFields) {
      const regex = new RegExp(`\\b${field}\\b`, 'i');
      if (regex.test(schema)) {
        findings.push(
          `### ⚠️ PII (Personally Identifiable Information) Field Detected: \`${field}\`\n` +
          `**Severity:** HIGH\n` +
          `**Risk:** Plaintext storage of sensitive user fields violates security guidelines and compliance regulations (GDPR, PCI-DSS).\n` +
          `**Fix:** Ensure password fields are hashed using bcrypt/argon2. Credit card and tax identifiers must be encrypted at rest or tokenized. Use DB-level columns comments or tags to identify PII fields for audit.`
        );
        score -= 10;
      }
    }

    // Check for raw concatenated queries (SQL Injection) in provided queries
    if (queries) {
      if (/\+.*['"\`]|['"\`].*\+/i.test(queries) || /\$\{.*\}/i.test(queries)) {
        findings.push(
          `### 🚨 Potential SQL Injection Vulnerability\n` +
          `**Severity:** CRITICAL\n` +
          `**Risk:** String concatenation or template literals detected in query constructions, opening paths for SQL Injection.\n` +
          `**Fix:** Always use parameterized queries (prepared statements) or safe ORM constructs. Never concatenate user variables directly into SQL strings.`
        );
        score -= 25;
      }
    }

    // Check for dangerous grants or wildcard commands
    if (/grant\s+all/i.test(schema)) {
      findings.push(
        `### 🔴 Excessive Privileges Detected (\`GRANT ALL\`)\n` +
        `**Severity:** HIGH\n` +
        `**Risk:** Violates the principle of least privilege. A compromised application session can drop tables or alter schemas.\n` +
        `**Fix:** Grant only the narrowest set of privileges required for operations: \`GRANT SELECT, INSERT, UPDATE, DELETE ON table TO user;\``
      );
      score -= 15;
    }

    if (findings.length === 0) {
      findings.push(`### 🎉 No Security Issues Found!\nSchema and queries look clean. Standard prepared statements and parameter bindings are highly recommended.`);
    }

    const responseText = [
      `# Database Security & Compliance Audit`,
      `## Security Health Score: **${Math.max(0, score)}/100**`,
      `## Audit Findings`,
      findings.join('\n\n---\n\n')
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
