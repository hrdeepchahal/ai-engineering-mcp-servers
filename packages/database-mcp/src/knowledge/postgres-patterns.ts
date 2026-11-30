/**
 * PostgreSQL Specific Knowledge Base
 * Specific patterns, syntax, behaviors, and quirks for PostgreSQL.
 */

export interface PostgresIndexType {
  name: string;
  description: string;
  useCase: string;
  syntax: string;
}

export const POSTGRES_INDEX_TYPES: PostgresIndexType[] = [
  {
    name: 'B-Tree',
    description: 'Default index type. Balanced tree structure for ranges and sorting.',
    useCase: 'Equality, ranges, ordering on most data types.',
    syntax: 'CREATE INDEX ON users (email);'
  },
  {
    name: 'GIN (Generalized Inverted Index)',
    description: 'Inverted index mapping elements/tokens to row matching keys. Ideal for multi-valued data.',
    useCase: 'JSONB columns, Full-Text search, Array columns.',
    syntax: 'CREATE INDEX ON users USING gin (settings jsonb_path_ops);'
  },
  {
    name: 'BRIN (Block Range Index)',
    description: 'Indexes ranges of values across block zones, creating tiny index sizes.',
    useCase: 'Very large tables (>50GB) sorted sequentially (e.g. timestamps, auto-increment IDs).',
    syntax: 'CREATE INDEX ON log_events USING brin (created_at);'
  },
  {
    name: 'GiST (Generalized Search Tree)',
    description: 'Template index for building custom index structures.',
    useCase: 'Geometric/geographic data (PostGIS), IP range checks, exclusion constraints.',
    syntax: 'CREATE INDEX ON rentals USING gist (during_dates);'
  }
];

export const POSTGRES_FEATURES = [
  {
    name: 'EXPLAIN (ANALYZE, BUFFERS)',
    description: 'Runs the query and outputs the actual timing, loop counts, and memory buffer read/write statistics.',
    syntax: 'EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE status = ?;',
    caveat: 'Warning: EXPLAIN ANALYZE actually executes the query. If you run it on an INSERT, UPDATE, or DELETE, it will modify data (unless run inside a rolled-back transaction).'
  },
  {
    name: 'JSONB vs JSON',
    description: 'JSONB stores parsed JSON binary (slower write, fast query, supports indexing). JSON stores raw text (faster write, slower query, no direct indexing).',
    syntax: "SELECT info->>'email' FROM users WHERE info @> '{\"status\": \"ACTIVE\"}';",
    caveat: 'Always prefer JSONB over JSON unless you only write and never query nested fields.'
  },
  {
    name: 'Row Locking (FOR UPDATE / FOR SHARE / FOR KEY SHARE)',
    description: 'Postgres has granular row-level locking modes.',
    syntax: `SELECT * FROM accounts WHERE id = 1 FOR UPDATE; -- Blocks all updates/deletes
SELECT * FROM users WHERE id = 1 FOR KEY SHARE; -- Permits updates to other columns if FK matches`,
    caveat: 'FOR KEY SHARE is the default lock mode used by Postgres foreign keys, reducing concurrency conflicts compared to FOR UPDATE.'
  },
  {
    name: 'Partial Indexes',
    description: 'Create indexes over specific subsets of rows.',
    syntax: 'CREATE INDEX idx_active_users ON users (email) WHERE deleted_at IS NULL;',
    caveat: 'Saves memory and disk space, and keeps index write overhead low.'
  }
];

export const POSTGRES_QUIRKS = [
  {
    name: 'No Auto-Index on Foreign Keys',
    detail: 'Unlike MySQL, PostgreSQL does NOT automatically create indexes on foreign key columns. You MUST define them manually to prevent full table scans on JOINs or parent table updates/deletes.'
  },
  {
    name: 'VACUUM / MVCC Overhead',
    detail: 'PostgreSQL updates create a new version of the row (dead tuple). The space is only reclaimed by VACUUM (or autovacuum). High-write workloads require careful autovacuum tuning to prevent table bloat.'
  },
  {
    name: 'Transaction Id Wraparound',
    detail: 'Postgres uses 32-bit transaction IDs. If 2 billion transactions occur without VACUUM FREEZE, the database will shut down to prevent data corruption.'
  }
];
