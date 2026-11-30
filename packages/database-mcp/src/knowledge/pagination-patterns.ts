/**
 * Pagination Patterns
 * Guides for implementing high-performance offset and cursor-based pagination.
 */

export interface PaginationPattern {
  type: 'OFFSET' | 'CURSOR';
  name: string;
  description: string;
  pros: string[];
  cons: string[];
  sqlExample: string;
  bestPractices: string[];
}

export const PAGINATION_PATTERNS: PaginationPattern[] = [
  {
    type: 'OFFSET',
    name: 'Offset-Based Pagination',
    description: 'Paginating using LIMIT and OFFSET.',
    pros: [
      'Easy to implement.',
      'Supports jumping to specific pages (e.g., page 5).',
      'Works regardless of sort order or unique keys.'
    ],
    cons: [
      'Terrible performance on large datasets (O(N) time complexity, where N is the offset).',
      'Unstable results (rows skipped or duplicated if data is inserted/deleted between pages).'
    ],
    sqlExample: `SELECT id, title, created_at
FROM articles
ORDER BY created_at DESC
LIMIT 20 OFFSET 10000;`,
    bestPractices: [
      'Only use for small tables (under 10,000 rows) or low maximum page limits.',
      'Always order by a unique column (e.g. ORDER BY created_at DESC, id DESC) to ensure deterministic results.',
      'For deep paging, rewrite to use deferred joins (seek primary keys first, then join tables).'
    ]
  },
  {
    type: 'CURSOR',
    name: 'Cursor-Based (Keyset) Pagination',
    description: 'Paginating by referencing a specific record from the previous page as the starting point for the next.',
    pros: [
      'Constant performance O(log N) using index seeks.',
      'Extremely stable (no duplicate or skipped records when data changes).',
      'Scales infinitely for infinite scroll UIs.'
    ],
    cons: [
      'Cannot jump to arbitrary page numbers (e.g. "Page 15").',
      'Requires sorting by a column (or columns) that can form a unique sequential key.'
    ],
    sqlExample: `-- Pagination by ID (Sequential)
SELECT id, title, created_at
FROM articles
WHERE id > 45210
ORDER BY id ASC
LIMIT 20;

-- Pagination by Timestamp + ID (Non-unique sort column)
SELECT id, title, created_at
FROM articles
WHERE (created_at < '2026-06-14 12:00:00')
   OR (created_at = '2026-06-14 12:00:00' AND id < 45210)
ORDER BY created_at DESC, id DESC
LIMIT 20;`,
    bestPractices: [
      'Always append the Primary Key (e.g., id) to the sort columns to guarantee uniqueness.',
      'Encode cursors (e.g., Base64 encode the cursor columns) before exposing them to the client.',
      'Ensure a composite index exists covering the WHERE/ORDER BY columns (e.g., index on (created_at, id)).'
    ]
  }
];

export const DEFERRED_JOIN_EXAMPLE = `/*
  Deferred Join Optimization for OFFSET Pagination.
  Instead of fetching all columns for discarded rows, fetch only IDs, then join back to get data.
*/
-- ❌ SLOW (fetches all columns for 10,020 rows, discards 10,000)
SELECT * FROM articles ORDER BY created_at DESC LIMIT 20 OFFSET 10000;

--  FAST (uses covering index for keys, then joins only 20 rows)
SELECT a.*
FROM articles a
JOIN (
  SELECT id FROM articles
  ORDER BY created_at DESC
  LIMIT 20 OFFSET 10000
) sub ON a.id = sub.id;`;
