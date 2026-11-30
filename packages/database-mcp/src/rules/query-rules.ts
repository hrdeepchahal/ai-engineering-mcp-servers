/**
 * Master Query Optimization Rules
 */

export const QUERY_RULES = `
QUERY OPTIMIZATION STANDARDS:
1. SELECT * is strictly forbidden. Always project specific columns.
2. Do not use OFFSET pagination on large datasets (>10k rows). Use Cursor (Keyset) pagination.
3. Avoid functions on indexed columns in WHERE clauses (e.g. WHERE YEAR(created_at) = 2026). Wrap values, not columns.
4. Avoid N+1 queries. Always eager-load relations using JOINs or ORM features.
5. Limit unbounded queries. Every query must have an explicit LIMIT or use streaming.
6. Match data types strictly. Avoid implicit type casting in JOINs or WHEREs.
7. Avoid leading wildcards in LIKE queries (e.g. LIKE '%search'). Use Full-Text indexing for keyword search.
8. Use EXISTS() instead of COUNT(*) for check-existence queries.
9. Prefer JOINs or EXISTS over IN subqueries.
10. Split OR clauses on different columns into UNION/UNION ALL if both columns are indexed separately.
`;
