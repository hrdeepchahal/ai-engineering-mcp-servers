/**
 * Connection Sizing & Pooling Patterns
 * Guidelines and sizing formulas for managing database connection pools safely.
 */

export interface PoolConfig {
  maxConnections: number;
  reservedConnections: number;
  podCount: number;
  calculatedPoolSize: number;
  warnings: string[];
}

export const CONNECTION_SEVERITY_THRESHOLDS = [
  { range: [0, 69], severity: 'OK', label: 'Healthy', action: 'Monitor connection usage normally.' },
  { range: [70, 84], severity: 'WARNING', label: 'Warning', action: 'Review pool configurations and transaction lengths.' },
  { range: [85, 94], severity: 'HIGH', label: 'High', action: 'Reduce application pool sizes, implement connection throttling, or upscale database instance.' },
  { range: [95, 99], severity: 'CRITICAL', label: 'Critical', action: 'Immediate action required. Drop idle connections, disable auto-scaling if it spikes pods, or provision higher limits.' },
  { range: [100, 100], severity: 'INCIDENT', label: 'Incident', action: 'Too many connections/Connection slots exhausted. Trigger incident response runbook.' }
];

export function calculatePoolSize(maxConnections: number, reservedConnections: number, podCount: number): PoolConfig {
  const available = maxConnections - reservedConnections;
  if (available <= 0) {
    return {
      maxConnections,
      reservedConnections,
      podCount,
      calculatedPoolSize: 1,
      warnings: ['Reserved connections exceeds or equals maximum connections! Limit set to 1.']
    };
  }

  const poolSize = Math.floor(available / podCount);
  const warnings: string[] = [];

  if (reservedConnections < Math.ceil(maxConnections * 0.1)) {
    warnings.push(`Reserved connections (${reservedConnections}) is less than recommended 10% of max_connections (${Math.ceil(maxConnections * 0.1)}). Danger of superuser lockout.`);
  }

  if (poolSize < 1) {
    warnings.push(`Calculated pool size is 0. Your pod count (${podCount}) is too high for the max_connections limit (${maxConnections}). You must scale down replicas or increase database connections.`);
  }

  return {
    maxConnections,
    reservedConnections,
    podCount,
    calculatedPoolSize: Math.max(1, poolSize),
    warnings
  };
}

export const NESTJS_POOLING_BEST_PRACTICES = {
  sequelize: `// ✅ Sequelize Connection Pool Configuration
new Sequelize({
  dialect: 'postgres',
  host: process.env.DB_HOST,
  port: 5432,
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  pool: {
    max: parseInt(process.env.DB_POOL_MAX || '20', 10),
    min: parseInt(process.env.DB_POOL_MIN || '5', 10),
    acquire: 30000, // max ms to wait for a connection before erroring
    idle: 10000     // max ms to keep idle connections open
  }
});`,
  typeorm: `// ✅ TypeORM Connection Pool Configuration
{
  type: 'postgres',
  host: process.env.DB_HOST,
  port: 5432,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  extra: {
    max: parseInt(process.env.DB_POOL_MAX || '20', 10), // Pool limit
    connectionTimeoutMillis: 30000,
    idleTimeoutMillis: 10000
  }
}`,
  prisma: `// ✅ Prisma Singleton Service Pattern
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

// Env configuration:
// DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=20"
`
};

export const CONNECTION_LEAK_PATTERNS = [
  {
    name: 'New PrismaClient Instantiated inside Request/Method',
    type: 'Prisma Leak',
    description: 'Instantiating new PrismaClient() inside loops or services creates a new connection pool for every call, leading to immediate connection exhaustion.',
    example: `// ❌ BAD:
async getUser(id: number) {
  const prisma = new PrismaClient(); // Creates new pool!
  return prisma.user.findUnique({ where: { id } });
}`,
    fix: 'Inject the singleton PrismaService in the constructor instead.'
  },
  {
    name: 'Unawaited Query inside Transaction Block',
    type: 'Transaction Leak',
    description: 'Running a query in a transaction without await causes the code block to complete and attempt to commit/rollback before the database actually finishes execution, leaving connections orphaned.',
    example: `// ❌ BAD:
await sequelize.transaction(async (t) => {
  sequelize.query('UPDATE users SET status = "ACTIVE"', { transaction: t }); // Missing await!
});`,
    fix: 'Always await all database operations within the transaction scope.'
  },
  {
    name: 'Missing Transaction Rollback on Error',
    type: 'Transaction Leak',
    description: 'Not calling rollback() in a catch block when managing transactions manually. The connection remains locked and active until it hits timeout limits.',
    example: `// ❌ BAD:
const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  await connection.query('INSERT INTO audit_logs...');
  await connection.commit();
} catch (err) {
  // Missing rollback!
  // Missing release!
}`,
    fix: `catch (err) {
  await connection.rollback();
  throw err;
} finally {
  connection.release();
}`
  },
  {
    name: 'HTTP Calls or CPU-heavy Tasks inside Transactions',
    type: 'Concurrency Bottleneck',
    description: 'Executing external network requests or intense computation inside a database transaction keeps the row locks and connection slot open for seconds, starving the connection pool.',
    example: `// ❌ BAD:
await prisma.$transaction(async (tx) => {
  const user = await tx.user.findUnique({ where: { id } });
  const payment = await stripe.charges.create({ ... }); // HTTP Call inside transaction!
  await tx.order.create({ data: { userId: user.id, paymentId: payment.id } });
});`,
    fix: 'Perform HTTP/external calls first, and keep only the database writes within the transaction boundary.'
  }
];

export const INCIDENT_RUNBOOK = [
  '1. **Check DB Active Connections**: Run query to count current connections (MySQL: `SHOW PROCESSLIST` or PostgreSQL: `SELECT count(*) FROM pg_stat_activity`).',
  '2. **Evaluate Connection Sizing**: Compare total active connections to DB `max_connections`. Check if we hit limit.',
  '3. **Correlate with Autoscaling Events**: Check replica count of application pods. Did HPA scale out replicas recently (e.g. from 2 to 20 pods)?',
  '4. **Scan for Idle Transactions**: Look for sessions in "idle in transaction" state (Postgres). These hold connections without performing work.',
  '5. **Identify Slow Queries holding slots**: Check for long-running queries (>5s) that occupy connections.',
  '6. **Identify Connection Leaks**: Check application logs for "Timeout acquiring connection" or look for patterns like `new PrismaClient()` in code reviews.',
  '7. **Mitigate via Replica Reduction**: If the DB is locked and pods are scaling up indefinitely (crash looping due to DB errors), temporarily downscale application pods or cap HPA limits.',
  '8. **Kill Idle/Leaked Connections**: Run DB admin queries to terminate idle-in-transaction connections.',
  '9. **Apply Sizing Optimization**: Reconfigure ORM pool parameters using the formula `(max_connections - reserved) / pod_count` and redeploy.'
];
