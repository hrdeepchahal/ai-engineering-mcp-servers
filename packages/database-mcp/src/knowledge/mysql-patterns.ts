/**
 * MySQL Specific Knowledge Base
 * Specific patterns, syntax, behaviors, and quirks for MySQL (InnoDB).
 */

export interface DialectFeature {
  name: string;
  description: string;
  syntax: string;
  caveat: string;
}

export const MYSQL_FEATURES: DialectFeature[] = [
  {
    name: 'EXPLAIN FORMAT=JSON',
    description: 'Generates detailed EXPLAIN output in JSON format, containing actual query costs (query_cost) and join buffer sizes.',
    syntax: 'EXPLAIN FORMAT=JSON SELECT * FROM users WHERE status = ?;',
    caveat: 'Only available in MySQL 5.6+. The query_cost value is a relative metric representing estimated logical read page costs.'
  },
  {
    name: 'JSON Operators',
    description: 'Syntax for querying JSON columns natively in MySQL.',
    syntax: `SELECT name, settings->'$.theme' AS theme 
FROM users 
WHERE JSON_EXTRACT(settings, '$.notifications') = true;`,
    caveat: 'Ensure you create virtual generated columns and index them if you query nested JSON fields frequently: ALTER TABLE users ADD COLUMN theme VARCHAR(20) GENERATED ALWAYS AS (settings->>"$.theme") STORED, ADD INDEX (theme);'
  },
  {
    name: 'Row Locking (FOR UPDATE / FOR SHARE)',
    description: 'Exclusive and shared locks on rows.',
    syntax: `SELECT * FROM accounts WHERE id = 1 FOR UPDATE; -- Exclusive Lock
SELECT * FROM articles WHERE id = 5 FOR SHARE;   -- Shared Lock (MySQL 8.0+)`,
    caveat: 'Locks are only applied if the query uses an index. Without an index, InnoDB locks the entire table (table lock). MySQL 8.0 supports NOWAIT and SKIP LOCKED.'
  },
  {
    name: 'Skip Locked & No Wait',
    description: 'Avoid waiting for locked rows in concurrent queues.',
    syntax: `SELECT * FROM tasks WHERE status = 'PENDING' LIMIT 1 FOR UPDATE SKIP LOCKED;`,
    caveat: 'Extremely useful for message queues. "SKIP LOCKED" returns the first unlocked rows, avoiding serialization bottlenecks. Only MySQL 8.0+.'
  },
  {
    name: 'Optimizer Hints',
    description: 'Manually guide the MySQL query optimizer on index selection.',
    syntax: 'SELECT * FROM users FORCE INDEX (idx_users_status) WHERE status = ?;',
    caveat: 'Use with extreme caution. If schema statistics change, forced indexes can cause catastrophic performance degradations.'
  }
];

export const MYSQL_QUIRKS = [
  {
    name: 'Foreign Key Index Auto-Creation',
    detail: 'Unlike PostgreSQL, MySQL InnoDB automatically creates an index on foreign key columns. However, it is still good practice to name them explicitly and ensure composite keys are structured properly.'
  },
  {
    name: 'Metadata Locking on Schema Changes',
    detail: 'Altering a table in MySQL can block all queries on that table if there are concurrent open transactions, causing connection exhaustion. MySQL 8.0 supports Online DDL for many operations, but caution is required.'
  },
  {
    name: 'Index Key Length Limits',
    detail: 'InnoDB has an index key prefix limit of 767 bytes (up to MySQL 5.6) or 3072 bytes (MySQL 5.7+). With utf8mb4 encoding, each character takes 4 bytes, so a VARCHAR(255) takes 1020 bytes.'
  }
];
