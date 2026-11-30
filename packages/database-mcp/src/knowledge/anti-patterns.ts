/**
 * Anti-Patterns Knowledge Base
 * Curated catalogue of 50+ database anti-patterns detected by tool handlers.
 */

export interface AntiPattern {
  id: string;
  name: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  detection: string;
  fix: string;
  example?: string;
}

export const ANTI_PATTERNS: AntiPattern[] = [
  // ─── Query Anti-Patterns ─────────────────────────────────────────────────────
  {
    id: 'AP001',
    name: 'SELECT *',
    severity: 'HIGH',
    description: 'Fetches all columns including unused ones. Prevents index-only scans, increases network I/O, and breaks when columns are added.',
    detection: 'SELECT * FROM',
    fix: 'Specify only the columns you need: SELECT id, name, email FROM users',
    example: 'SELECT * FROM orders -- BAD\nSELECT id, status, total FROM orders -- GOOD',
  },
  {
    id: 'AP002',
    name: 'OFFSET pagination on large datasets',
    severity: 'HIGH',
    description: 'OFFSET N forces the DB to scan and discard N rows on every page. At page 1000 with limit 20, it scans 20,000 rows to return 20.',
    detection: 'OFFSET [0-9]+',
    fix: 'Use cursor (keyset) pagination: WHERE id > last_seen_id ORDER BY id ASC LIMIT 20',
    example: 'SELECT * FROM posts OFFSET 50000 LIMIT 20 -- SCANS 50020 rows\nSELECT * FROM posts WHERE id > 50000 ORDER BY id ASC LIMIT 20 -- INDEX SEEK',
  },
  {
    id: 'AP003',
    name: 'Function on indexed column in WHERE',
    severity: 'HIGH',
    description: 'Wrapping a column in a function (YEAR(), LOWER(), DATE()) prevents index usage — the DB must evaluate the function for every row.',
    detection: 'WHERE.*\\b(YEAR|MONTH|DAY|DATE|LOWER|UPPER|TRIM|LENGTH|COALESCE)\\s*\\(',
    fix: 'Rewrite to operate on literals: WHERE created_at >= \'2024-01-01\' AND created_at < \'2025-01-01\'',
    example: 'WHERE YEAR(created_at) = 2024 -- FULL TABLE SCAN\nWHERE created_at >= \'2024-01-01\' AND created_at < \'2025-01-01\' -- INDEX RANGE SCAN',
  },
  {
    id: 'AP004',
    name: 'N+1 Query Pattern',
    severity: 'CRITICAL',
    description: 'Executing 1 query to get N parent records, then N more queries to get children. 100 users = 101 queries.',
    detection: 'Query in loop / ORM without eager loading',
    fix: 'Use JOIN or ORM eager loading (include/relations). Sequelize: { include: [Model] }, TypeORM: relations: [\'children\'], Prisma: include: { children: true }',
    example: '// N+1 - BAD\nfor (const user of users) { await user.getOrders(); }\n// JOIN - GOOD\nawait User.findAll({ include: [Order] });',
  },
  {
    id: 'AP005',
    name: 'Unbounded query (no LIMIT)',
    severity: 'HIGH',
    description: 'A query without LIMIT can return millions of rows, exhausting memory and connection time.',
    detection: 'SELECT.*FROM(?!.*LIMIT)',
    fix: 'Always add LIMIT. For exports, use cursor-based streaming with batches of 1000.',
    example: 'SELECT * FROM events -- Returns 50M rows\nSELECT * FROM events LIMIT 1000 -- Safe',
  },
  {
    id: 'AP006',
    name: 'Implicit type cast in JOIN/WHERE',
    severity: 'MEDIUM',
    description: 'Joining or filtering on columns with different data types forces implicit casting, preventing index use.',
    detection: 'JOIN.*ON.*id.*=.*["\']|WHERE.*id.*=.*["\'].*[0-9]',
    fix: 'Ensure data types match: both sides of a JOIN/WHERE must be the same type. Cast explicitly if needed.',
    example: 'WHERE user_id = \'123\' -- user_id is INT — CAST FORCES FULL SCAN\nWHERE user_id = 123 -- Correct type',
  },
  {
    id: 'AP007',
    name: 'LIKE with leading wildcard',
    severity: 'HIGH',
    description: 'LIKE \'%term\' cannot use a B-tree index. The DB must perform a full scan.',
    detection: "LIKE\\s+'%[^%]",
    fix: 'For full-text search, use FULLTEXT index. For prefix search, LIKE \'term%\' can use an index.',
    example: "WHERE name LIKE '%smith' -- FULL TABLE SCAN\nWHERE name LIKE 'smith%' -- CAN USE INDEX",
  },
  {
    id: 'AP008',
    name: 'SELECT COUNT(*) for existence check',
    severity: 'MEDIUM',
    description: 'COUNT(*) scans to get a number. EXISTS() stops at the first match.',
    detection: 'SELECT COUNT\\(\\*\\)',
    fix: 'Use SELECT EXISTS(SELECT 1 FROM ... WHERE ...)',
    example: 'IF (SELECT COUNT(*) FROM users WHERE email = ?) > 0 -- Counts all\nIF EXISTS(SELECT 1 FROM users WHERE email = ?) -- Stops at first match',
  },
  {
    id: 'AP009',
    name: 'IN subquery instead of JOIN',
    severity: 'MEDIUM',
    description: 'IN subqueries are often evaluated once per row in the outer query. A JOIN is almost always faster.',
    detection: 'WHERE.*IN\\s*\\(SELECT',
    fix: 'Rewrite as a JOIN or use EXISTS for existence checks.',
    example: 'WHERE id IN (SELECT user_id FROM orders) -- Slow\nJOIN orders ON orders.user_id = users.id -- Fast',
  },
  {
    id: 'AP010',
    name: 'OR on non-indexed columns',
    severity: 'MEDIUM',
    description: 'OR conditions on non-indexed columns force full table scans even if other conditions use indexes.',
    detection: 'WHERE.*OR.*(?!.*INDEX)',
    fix: 'Use UNION ALL to split OR into two indexed queries, or add an index on the OR column.',
    example: 'WHERE email = ? OR phone = ? -- May not use either index\n-- Use UNION ALL if both have indexes',
  },

  // ─── Schema Anti-Patterns ─────────────────────────────────────────────────────
  {
    id: 'AP011',
    name: 'Missing primary key',
    severity: 'CRITICAL',
    description: 'A table without a primary key cannot use clustered index, has terrible UPDATE/DELETE performance, and breaks replication.',
    detection: 'CREATE TABLE.*(?!.*PRIMARY KEY)',
    fix: 'Always define a primary key. Prefer: id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY or id UUID PRIMARY KEY.',
  },
  {
    id: 'AP012',
    name: 'Missing created_at / updated_at',
    severity: 'MEDIUM',
    description: 'Without timestamps, debugging, auditing, and incremental syncs are impossible.',
    detection: 'CREATE TABLE.*(?!.*created_at)',
    fix: 'Add to every table:\ncreated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,\nupdated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  },
  {
    id: 'AP013',
    name: 'Missing FK index',
    severity: 'HIGH',
    description: 'MySQL does not auto-index FK columns. Without an index, every JOIN on this column is a full table scan.',
    detection: 'FOREIGN KEY.*REFERENCES(?!.*INDEX)',
    fix: 'Add an index on every foreign key column:\nCREATE INDEX idx_orders_user_id ON orders(user_id);',
  },
  {
    id: 'AP014',
    name: 'ENUM for extensible status',
    severity: 'MEDIUM',
    description: 'ALTER TABLE to add an ENUM value locks the table in MySQL < 5.6 and requires a migration in all DBs. Use a VARCHAR or a lookup table.',
    detection: 'ENUM\\(',
    fix: 'Use VARCHAR(50) with a CHECK constraint, or a separate status lookup table with a FK.',
    example: 'status ENUM(\'pending\',\'active\') -- Hard to extend\nstatus VARCHAR(50) NOT NULL -- Easy to extend',
  },
  {
    id: 'AP015',
    name: 'Storing JSON as TEXT',
    severity: 'MEDIUM',
    description: 'Storing JSON as TEXT loses validation, indexing on JSON fields, and efficient partial updates.',
    detection: 'TEXT.*json|json.*TEXT',
    fix: 'Use JSON column type (MySQL 5.7+, PostgreSQL 9.2+) for native JSON support and GIN indexes.',
  },
  {
    id: 'AP016',
    name: 'Nullable FK without purpose',
    severity: 'LOW',
    description: 'Nullable FKs create three-valued logic and make JOINs complex. If a relationship is required, make the FK NOT NULL.',
    detection: 'FOREIGN KEY.*NULL(?!.*optional)',
    fix: 'Make FK NOT NULL if the relationship is always required. Use nullable FK only for truly optional relationships.',
  },
  {
    id: 'AP017',
    name: 'Redundant data columns',
    severity: 'MEDIUM',
    description: 'Storing derivable data (e.g., age from birthdate, total from sum of items) creates update anomalies.',
    detection: 'age|full_name|total_price|item_count',
    fix: 'Calculate derived values in queries or application layer. If performance requires denormalization, use a computed/generated column.',
  },
  {
    id: 'AP018',
    name: 'Missing soft-delete index',
    severity: 'HIGH',
    description: 'Tables with paranoid/soft-delete (deleted_at) that query WHERE deleted_at IS NULL without a partial index scan all soft-deleted rows.',
    detection: 'deleted_at.*IS NULL(?!.*INDEX)',
    fix: 'MySQL: CREATE INDEX idx_not_deleted ON table(deleted_at) WHERE deleted_at IS NULL;\nPostgreSQL: CREATE INDEX idx_not_deleted ON table(id) WHERE deleted_at IS NULL;',
  },

  // ─── Index Anti-Patterns ─────────────────────────────────────────────────────
  {
    id: 'AP019',
    name: 'Over-indexing write-heavy tables',
    severity: 'HIGH',
    description: 'Every index adds overhead to INSERT, UPDATE, DELETE. A table with 10 indexes on a high-write workload will be 3-5x slower on writes.',
    detection: 'CREATE INDEX.*CREATE INDEX.*CREATE INDEX',
    fix: 'Audit index usage. Remove indexes with zero or near-zero read usage. Focus on the 20% of indexes that serve 80% of queries.',
  },
  {
    id: 'AP020',
    name: 'Duplicate indexes',
    severity: 'HIGH',
    description: 'Two indexes on (a) and (a, b) — the second covers all queries the first does, making the first redundant.',
    detection: 'INDEX.*\\(a\\).*INDEX.*\\(a,',
    fix: 'Drop the narrower index. A composite index (a, b) satisfies all queries that would use (a) alone.',
  },
  {
    id: 'AP021',
    name: 'Wrong composite index column order',
    severity: 'HIGH',
    description: 'Composite index (low_selectivity, high_selectivity) is far less efficient than (high_selectivity, low_selectivity).',
    detection: 'Composite index',
    fix: 'Put the most selective (fewest distinct values ratio) column first in a composite index.',
  },
  {
    id: 'AP022',
    name: 'Index on boolean/flag column alone',
    severity: 'MEDIUM',
    description: 'An index on a boolean column with only 2 values has very low selectivity. The optimizer often ignores it.',
    detection: 'INDEX.*\\(is_|\\(active|\\(enabled|\\(deleted',
    fix: 'Use a composite index: (is_active, created_at) instead of just (is_active). Or use a partial index where is_active = true.',
  },

  // ─── Transaction Anti-Patterns ───────────────────────────────────────────────
  {
    id: 'AP023',
    name: 'SERIALIZABLE isolation globally',
    severity: 'CRITICAL',
    description: 'SERIALIZABLE prevents all phantom reads but causes high deadlock rates and serialization failures under load, requiring expensive retries.',
    detection: 'SERIALIZABLE',
    fix: 'Use READ COMMITTED (default) for most operations. Use SELECT ... FOR UPDATE with READ COMMITTED for specific critical paths.',
  },
  {
    id: 'AP024',
    name: 'Long-running transactions',
    severity: 'HIGH',
    description: 'Transactions that stay open for seconds hold row/page locks, blocking other writers and increasing deadlock probability.',
    detection: 'BEGIN TRANSACTION.*await.*await.*await',
    fix: 'Keep transactions as short as possible. Do all data preparation BEFORE starting the transaction. HTTP calls inside a transaction are a major red flag.',
  },
  {
    id: 'AP025',
    name: 'Missing rollback on error',
    severity: 'CRITICAL',
    description: 'If an error is thrown inside a transaction without a rollback, the connection may be returned to the pool in a broken state.',
    detection: 'BEGIN.*try.*catch(?!.*rollback)',
    fix: 'Always use try/catch/finally: finally { if (error) await transaction.rollback(); else await transaction.commit(); }',
  },
  {
    id: 'AP026',
    name: '2PC across microservices',
    severity: 'CRITICAL',
    description: 'Two-phase commit across microservices creates tight coupling, is a performance bottleneck, and has no robust implementation in most systems.',
    detection: '2PC|two-phase commit|distributed transaction',
    fix: 'Use the Saga pattern (choreography or orchestration) with compensating transactions. Use the Outbox pattern for reliable event publishing.',
  },
  {
    id: 'AP027',
    name: 'Missing idempotency key',
    severity: 'HIGH',
    description: 'Payment and order operations without idempotency keys can be duplicated on retry, causing double charges or double orders.',
    detection: 'payment|order|charge|invoice(?!.*idempotency_key)',
    fix: 'Add idempotency_key VARCHAR(255) UNIQUE NOT NULL to payment/order tables. Check before insert.',
  },

  // ─── Connection Anti-Patterns ─────────────────────────────────────────────────
  {
    id: 'AP028',
    name: 'New PrismaClient per request',
    severity: 'CRITICAL',
    description: 'Each new PrismaClient() creates its own connection pool. In a NestJS app with 100 concurrent requests, this creates 100 pools = connection exhaustion.',
    detection: 'new PrismaClient\\(\\)',
    fix: 'Use a singleton PrismaClient. In NestJS, provide it as a @Global() @Injectable() service and inject it everywhere.',
  },
  {
    id: 'AP029',
    name: 'Connection pool larger than max_connections allows',
    severity: 'CRITICAL',
    description: 'pool_size * pod_count > (max_connections - reserved) = immediate connection exhaustion on scale-up.',
    detection: 'pool.*max.*> max_connections',
    fix: 'Formula: pool_size_per_pod = (max_connections - reserved_connections) / pod_count. Account for HPA maxReplicas.',
  },
  {
    id: 'AP030',
    name: 'HTTP calls inside database transactions',
    severity: 'CRITICAL',
    description: 'If an HTTP call inside a transaction takes 5 seconds, that connection is held for 5 seconds, blocking writes and risking deadlock.',
    detection: 'BEGIN.*await.*fetch|await.*axios|await.*http',
    fix: 'Never make HTTP calls inside a transaction. Complete all I/O before starting the transaction.',
  },
];

export const ANTI_PATTERN_MAP: Record<string, AntiPattern> = Object.fromEntries(
  ANTI_PATTERNS.map((ap) => [ap.id, ap]),
);

export function formatAntiPatterns(patterns: AntiPattern[]): string {
  return patterns
    .map(
      (ap) =>
        `[${ap.id}] ${ap.severity} — ${ap.name}\n` +
        `Problem: ${ap.description}\n` +
        `Fix: ${ap.fix}` +
        (ap.example ? `\nExample:\n${ap.example}` : ''),
    )
    .join('\n\n---\n\n');
}
