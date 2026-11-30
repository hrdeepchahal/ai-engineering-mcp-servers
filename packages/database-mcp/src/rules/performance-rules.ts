/**
 * Master Performance Rules
 */

export const PERFORMANCE_RULES = `
PERFORMANCE & CONCURRENCY STANDARDS:
1. Avoid global SERIALIZABLE isolation. Use READ COMMITTED with selective FOR UPDATE locks.
2. Keep transaction blocks as short as possible. Never make HTTP calls or long computations inside a transaction block.
3. Every transaction block must use a try/catch/finally sequence that ensures rollback on error and resource release.
4. Do not use 2PC (Two-Phase Commit) for distributed transactions. Use the Saga or Transactional Outbox pattern.
5. Use optimistic locking (version column) for high-concurrency resources rather than database row locks where possible.
6. Design composite indexes based on selectivity (highest cardinality first) and query needs (equality filters before range filters).
7. Audit and drop unused, duplicate, or redundant indexes regularly to keep write performance high.
`;
