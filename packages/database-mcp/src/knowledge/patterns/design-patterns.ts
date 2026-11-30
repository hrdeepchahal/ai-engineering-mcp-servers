/**
 * Database Schema Design Patterns
 * Pre-defined patterns for common system designs, ready to be recommended or generated.
 */

export interface DesignPattern {
  id: string;
  name: string;
  description: string;
  ddlExample: string;
  ormExample: string;
  bestPractices: string[];
}

export const DESIGN_PATTERNS: DesignPattern[] = [
  {
    id: 'DP001',
    name: 'Soft Delete (Paranoid Table)',
    description: 'Marking records as deleted without physically removing them from the table.',
    ddlExample: `-- MySQL soft-delete column and index
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMP NULL;
CREATE INDEX idx_users_deleted_at ON users(deleted_at);

-- PostgreSQL partial index (avoids indexing deleted rows)
CREATE INDEX idx_users_active_id ON users(id) WHERE deleted_at IS NULL;`,
    ormExample: `// Sequelize Definition
@Table({ paranoid: true })
class User extends Model {
  @Column
  deletedAt: Date;
}

// TypeORM Definition
class User {
  @DeleteDateColumn()
  deletedAt: Date;
}

// Prisma Definition
model User {
  id        Int       @id @default(autoincrement())
  deletedAt DateTime?
}`,
    bestPractices: [
      'Always use a partial index on PostgreSQL (WHERE deleted_at IS NULL) to reduce index size.',
      'Ensure all unique constraints include deleted_at or are partial unique indexes (e.g. unique email where deleted_at is null), otherwise you cannot re-create a deleted record with the same unique value.',
      'Be aware that soft deletes degrade SELECT performance if queries forget to filter or if indexes do not account for deleted_at.'
    ]
  },
  {
    id: 'DP002',
    name: 'Audit Trail (System Versioning)',
    description: 'Tracking who created, updated, or deleted a row and when.',
    ddlExample: `CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  table_name VARCHAR(100) NOT NULL,
  record_id VARCHAR(100) NOT NULL,
  action ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
  old_values JSON,
  new_values JSON,
  changed_by_id INT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`,
    ormExample: `// Typically implemented via ORM Hooks/Subscribers
@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface {
  afterUpdate(event: UpdateEvent<any>) {
    // Write to audit log table...
  }
}`,
    bestPractices: [
      'Store changes as JSON differences rather than duplicating columns.',
      'Write audit logs asynchronously or use DB triggers to avoid slowing down primary transactions.',
      'Never allow updates or deletes on the audit_logs table itself (make it append-only).'
    ]
  },
  {
    id: 'DP003',
    name: 'Multi-Tenant (Shared Database, Shared Schema)',
    description: 'Supporting multiple distinct clients (tenants) inside a single database/table set.',
    ddlExample: `CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id UUID NOT NULL,
  email VARCHAR(255) NOT NULL,
  -- Note: tenant_id must be in the unique composite index
  UNIQUE KEY uq_tenant_email (tenant_id, email)
);

CREATE INDEX idx_users_tenant ON users(tenant_id);`,
    ormExample: `// TypeORM Global Scope / Filter pattern or NestJS Request-scoped injection
// Always append where: { tenantId } automatically in service layers.`,
    bestPractices: [
      'Ensure every foreign key relation starts with tenant_id, or is checked against tenant_id in the application layer.',
      'Create composite indexes starting with tenant_id (e.g., (tenant_id, created_at)) to optimize tenant-specific queries.',
      'Use database Row-Level Security (RLS) in PostgreSQL as a fail-safe to prevent cross-tenant data leaks.'
    ]
  },
  {
    id: 'DP004',
    name: 'Transactional Outbox Pattern',
    description: 'Ensuring reliable message publishing from database updates by writing events to a local database table within the same transaction.',
    ddlExample: `CREATE TABLE outbox_events (
  id UUID PRIMARY KEY,
  aggregate_type VARCHAR(100) NOT NULL,
  aggregate_id VARCHAR(100) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  payload JSONB NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, PROCESSED, FAILED
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL
);

CREATE INDEX idx_outbox_pending ON outbox_events(status, created_at) 
WHERE status = 'PENDING';`,
    ormExample: `// inside a transaction:
await prisma.$transaction(async (tx) => {
  const order = await tx.order.create({ data: orderData });
  await tx.outboxEvent.create({
    data: {
      id: uuidv4(),
      aggregateType: 'Order',
      aggregateId: order.id,
      eventType: 'OrderCreated',
      payload: order
    }
  });
});`,
    bestPractices: [
      'Use a separate background worker process (e.g., Debezium CDC or a polling worker using SKIP LOCKED) to publish events and mark them as PROCESSED.',
      'Keep payloads relatively small, storing only IDs or essential event data.',
      'Implement partition/archiving on outbox_events to purge processed records regularly.'
    ]
  },
  {
    id: 'DP005',
    name: 'Saga Pattern (Distributed Transactions)',
    description: 'Managing transactions spanning multiple microservices/databases using compensating actions.',
    ddlExample: `CREATE TABLE saga_instances (
  id UUID PRIMARY KEY,
  saga_type VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL, -- STARTED, COMPLETED, COMPENSATING, FAILED
  payload JSONB NOT NULL,
  current_step VARCHAR(50) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`,
    ormExample: `// Sequentially executing services and saving state. 
// If step 3 fails, orchestrator triggers rollback methods for step 2 and step 1.`,
    bestPractices: [
      'Use Saga Orchestration (a central controller coordinator) for complex flows with many steps.',
      'Use Saga Choreography (event-driven) for simple, decentralized flows.',
      'Ensure every step action is completely idempotent, since retries are common in distributed networks.'
    ]
  },
  {
    id: 'DP006',
    name: 'Event Sourcing',
    description: 'Storing the state of an business entity as a sequence of state-changing events.',
    ddlExample: `CREATE TABLE events (
  id BIGSERIAL PRIMARY KEY,
  aggregate_id UUID NOT NULL,
  version INT NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (aggregate_id, version)
);

CREATE TABLE snapshots (
  aggregate_id UUID PRIMARY KEY,
  version INT NOT NULL,
  state JSONB NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`,
    ormExample: `// Reading all events for aggregate_id:
// SELECT payload FROM events WHERE aggregate_id = ? ORDER BY version ASC;
// Apply each event payload to reconstruct object state.`,
    bestPractices: [
      'Write events as append-only. Never run UPDATE or DELETE on the events table.',
      'Use snapshot tables to avoid replaying millions of events when loading old entities.',
      'Enforce strict optimistic locking using the version column to prevent race conditions.'
    ]
  }
];
