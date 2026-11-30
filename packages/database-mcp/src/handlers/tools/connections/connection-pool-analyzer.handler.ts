import { IToolHandler, ToolDefinition, CallToolResult } from '../../tool-handler.interface.js';
import { calculatePoolSize, NESTJS_POOLING_BEST_PRACTICES } from '../../../knowledge/connection-patterns.js';

export class ConnectionPoolAnalyzerToolHandler implements IToolHandler {
  readonly definition: ToolDefinition = {
    name: 'connection_pool_analyzer',
    description: 'Analyzes database connection pool configurations based on DB limits and replica (pod) counts.',
    inputSchema: {
      type: 'object',
      properties: {
        maxConnections: {
          type: 'integer',
          description: 'Database max_connections setting (e.g. 500)'
        },
        reservedConnections: {
          type: 'integer',
          description: 'Connections reserved for admin/superusers (recommended ~10% of max, e.g. 50)'
        },
        podCount: {
          type: 'integer',
          description: 'Total concurrent application instances or pods (e.g. 20)'
        }
      },
      required: ['maxConnections', 'reservedConnections', 'podCount']
    }
  };

  handle(args: Record<string, unknown>): CallToolResult {
    const maxConnections = args.maxConnections as number;
    const reservedConnections = args.reservedConnections as number;
    const podCount = args.podCount as number;

    const result = calculatePoolSize(maxConnections, reservedConnections, podCount);
    
    // Evaluate severity based on utilization of connections
    const totalAllocated = result.calculatedPoolSize * podCount;
    const ratio = totalAllocated / maxConnections;
    
    let severity = 'OK';
    let summary = 'Healthy allocation config.';
    if (ratio >= 1.0) {
      severity = 'INCIDENT';
      summary = 'CRITICAL OVERALLOCATION! Your connection pool total size exceeds the maximum database connections, which will trigger Too Many Connections errors.';
    } else if (ratio >= 0.95) {
      severity = 'CRITICAL';
      summary = 'Dangerous allocation levels. Close to database maximum capacity.';
    } else if (ratio >= 0.85) {
      severity = 'HIGH';
      summary = 'High allocation headroom. Minimal safety buffer.';
    } else if (ratio >= 0.70) {
      severity = 'WARNING';
      summary = 'Review allocation limit. Recommended headroom is 15-30% for spikes.';
    }

    const warningSection = result.warnings.length > 0
      ? `### Warnings / Risks Detected\n${result.warnings.map(w => `*   ⚠️ ${w}`).join('\n')}`
      : '### Warnings / Risks Detected\n*   ✅ No config allocation issues found.';

    const responseText = [
      `# Connection Pool Analysis Report`,
      `## Severity: **${severity}** (${summary})`,
      `## Calculation Results`,
      `*   **Max DB Connections:** ${maxConnections}`,
      `*   **Admin Reserved Connections:** ${reservedConnections}`,
      `*   **App Pods (Replicas):** ${podCount}`,
      `*   **Recommended Pool Size per Pod:** **${result.calculatedPoolSize}**`,
      `*   **Total Allocated Pool Connections:** ${totalAllocated} / ${maxConnections} (${(ratio * 100).toFixed(1)}% utilization)`,
      warningSection,
      `## Recommended NestJS Configurations`,
      `### Sequelize Config:\n\`\`\`typescript\n${NESTJS_POOLING_BEST_PRACTICES.sequelize.replace(/max:\s*parseInt\(.*\)/, `max: ${result.calculatedPoolSize}`)}\n\`\`\``,
      `### TypeORM Config:\n\`\`\`typescript\n${NESTJS_POOLING_BEST_PRACTICES.typeorm.replace(/max:\s*parseInt\(.*\)/, `max: ${result.calculatedPoolSize}`)}\n\`\`\``,
      `### Prisma Config:\n\`\`\`typescript\n${NESTJS_POOLING_BEST_PRACTICES.prisma}\n// Connection URL Parameter:\n// DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=${result.calculatedPoolSize}"\n\`\`\``
    ].join('\n\n');

    return {
      content: [{ type: 'text', text: responseText }]
    };
  }
}
