/**
 * Index Design Patterns & Recipes
 * Structured guidelines for designing performant indexes in MySQL and PostgreSQL.
 */

export interface IndexPattern {
  name: string;
  description: string;
  rationale: string;
  example: string;
  rules: string[];
}

export const INDEX_PATTERNS: IndexPattern[] = [
  {
    name: 'Composite Index Column Ordering (Selectivity-First)',
    description: 'Rules for ordering columns in a composite (multi-column) index.',
    rationale: 'The database engine evaluates index columns from left to right. Putting the most selective columns first filters out the most rows early, optimizing query execution.',
    example: `SELECT * FROM users WHERE status = 'ACTIVE' AND email = 'user@example.com';
-- BAD: CREATE INDEX idx_users_status_email ON users(status, email); (status is low selectivity)
-- GOOD: CREATE INDEX idx_users_email_status ON users(email, status); (email is high selectivity)`,
    rules: [
      'Put columns filtered with equality (=) first.',
      'Put high-selectivity columns (unique/rare values) before low-selectivity columns (e.g., status, gender).',
      'Put columns used in range conditions (<, >, BETWEEN, LIKE) last.',
      'Order columns used in ORDER BY / GROUP BY after equality columns.'
    ]
  },
  {
    name: 'Covering Index Pattern',
    description: 'An index that contains all columns requested by a query, avoiding the heap/table lookup step.',
    rationale: 'If all selected columns are inside the index, the database can return the result directly from the index tree (Index-Only Scan), which is much faster than fetching data blocks from disk.',
    example: `SELECT id, email, role FROM users WHERE email = ?;
-- GOOD (Postgres): CREATE INDEX idx_users_email_include ON users(email) INCLUDE (role);
-- GOOD (MySQL): CREATE INDEX idx_users_email_role ON users(email, role);`,
    rules: [
      'Identify critical, high-frequency read queries.',
      'Add the filter column(s) as the index keys.',
      'Add the projected (selected) columns using INCLUDE (Postgres) or as trailing index keys (MySQL).',
      'Avoid over-using covering indexes on write-heavy tables (increases write overhead).'
    ]
  },
  {
    name: 'Partial/Filtered Index Pattern',
    description: 'An index built over a subset of rows defined by a conditional clause.',
    rationale: 'Saves disk space and memory. Keeps index updates cheap by only indexing rows that will actually be queried.',
    example: `SELECT * FROM orders WHERE status = 'PENDING';
-- GOOD (Postgres): CREATE INDEX idx_pending_orders ON orders(id) WHERE status = 'PENDING';
SELECT * FROM users WHERE deleted_at IS NULL;
-- GOOD (Postgres): CREATE INDEX idx_active_users ON users(id) WHERE deleted_at IS NULL;`,
    rules: [
      'Use when querying a specific, small partition of a table (e.g. active rows, uncompleted tasks, failed jobs).',
      'Ensure the query WHERE clause matches or is a subset of the index WHERE clause.',
      'Note: MySQL 8.0 does not support true partial indexes (use composite indexes with status instead). PostgreSQL supports partial indexes natively.'
    ]
  },
  {
    name: 'Hash vs B-tree Index Selection',
    description: 'Choosing the correct index structure based on operations.',
    rationale: 'B-tree is the default and supports range queries, ordering, and prefix matches. Hash indexes only support exact equality (=) but can be slightly faster for exact lookups.',
    example: `-- PostgreSQL Hash Index:
CREATE INDEX idx_users_uuid ON users USING hash (uuid);`,
    rules: [
      'Use B-tree (default) for 95%+ of workloads.',
      'Use Hash indexes only if you only query with equality (=) and never use ranges (<, >, BETWEEN) or ordering.',
      'In PostgreSQL, Hash indexes are WAL-logged since v10, making them replication-safe, but B-tree remains highly optimized.'
    ]
  },
  {
    name: 'Full-Text Search Index Pattern',
    description: 'Indexes designed for complex word/text queries rather than exact string matches.',
    rationale: 'Standard B-tree indexes cannot optimize leading wildcards (e.g., LIKE %word%). Full-Text indexes index individual tokens.',
    example: `-- MySQL Full-Text:
CREATE FULLTEXT INDEX idx_posts_content ON posts(title, content);
SELECT * FROM posts WHERE MATCH(title, content) AGAINST('database optimization' IN NATURAL LANGUAGE MODE);

-- PostgreSQL GIN/GiST on tsvector:
CREATE INDEX idx_posts_tsv ON posts USING gin (to_tsvector('english', content));`,
    rules: [
      'Do not use LIKE %word% for keyword search over large text columns.',
      'Use MySQL FULLTEXT for InnoDB tables.',
      'Use PostgreSQL GIN index with tsvector for robust, feature-rich full-text search.'
    ]
  }
];
