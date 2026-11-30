/**
 * Master Schema Design Rules
 */

export const SCHEMA_RULES = `
SCHEMA DESIGN STANDARDS:
1. Every table must have a Primary Key (id BIGINT UNSIGNED AUTO_INCREMENT or id UUID).
2. Every table must have audit timestamps (created_at, updated_at).
3. Every Foreign Key column must have a matching index (MySQL auto-creates, PostgreSQL does NOT).
4. Avoid using ENUM for fields that may expand in the future. Use VARCHAR with CHECK or lookup tables.
5. Use JSONB (Postgres) or JSON (MySQL) instead of TEXT for storing JSON payloads.
6. Make Foreign Keys NOT NULL unless the relationship is truly optional.
7. Avoid storing derivable data columns. Use computed/generated columns if denormalization is required for performance.
8. Paranoid/Soft-deleted tables must have a partial index on (deleted_at IS NULL).
`;
