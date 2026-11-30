# Database MCP Server — Implementation Plan

A **pure-knowledge, AI-powered Database Assistant** for MySQL and PostgreSQL. The server acts as a
Senior DBA, Database Architect, Data Modeler, and Production Support Engineer — all via MCP
tool calls. No live database connection needed (v1); it reasons from the schemas, queries, and
logs you provide as input.

---

## ✅ Tool Evaluation — User Suggestions

### Batch 1 (6 tools — all accepted)

| Tool | Decision | Reason |
|------|----------|--------|
| `compare_schema` | ✅ **Accept — Phase 2** | Declarative diff (current → desired) is how Atlas/Flyway work. Fills a real gap between `schema_review` and `generate_migration`. |
| `transaction_advisor` | ✅ **Accept — Phase 1** | Transaction design is frequently wrong. Isolation levels, locking, rollback strategy — pure DBA knowledge with no equivalent in existing tools. High value. |
| `workload_analyzer` | ✅ **Accept — Phase 2** | Analyzing queries in bulk (from real query logs) is how DBAs actually work. Reveals shared bottlenecks a single-query tool misses. |
| `query_cost_estimator` | ✅ **Accept — Phase 2** | Unique angle: *before execution* risk estimation. Partially overlaps with `explain_query` but pre-execution focus is distinct and valuable for prod safety. |
| `nestjs_repository_reviewer` | ✅ **Accept — Phase 1** | 🌟 **Star addition.** Perfect cross-MCP bridge tool. Reviews real NestJS Sequelize/TypeORM code for N+1, missing transactions, unsafe queries. Directly serves your stack. |
| `review_system_design` | ✅ **Accept — Phase 3** | High-level architecture review at scale ("5M users"). Elevates the MCP from query tool to System Design Reviewer. |

### Batch 2 — Connection Management (2 tools)

| Tool | Decision | Reason |
|------|----------|--------|
| `connection_pool_analyzer` | ✅ **Upgrade → Phase 1** | Was Phase 2. Promoted because connection exhaustion (`Too many connections` / `remaining connection slots`) is one of the top-3 production incidents. Must be in Core Pack. |
| `connection_leak_detector` | ✅ **Accept — Phase 1** | 🌟 **New tool.** Detects unreleased connections, missing rollbacks, per-request `new PrismaClient()`, connection leaks in NestJS services. Critical for Kubernetes auto-scaled apps. |

---

## Design Philosophy

> **"Best answer, not just an answer."**

Every tool must:
1. **Analyse first** — detect the actual problem
2. **Explain clearly** — root cause + why it matters
3. **Give a concrete fix** — SQL, config, or code ready to paste
4. **Warn about tradeoffs** — nothing is free

The server is built to be **composable with your other MCP servers**:
- 🔗 **NestJS MCP** → generates TypeORM entities / Prisma schemas / Sequelize models from a DB schema
- 🔗 **Helm MCP** → health-check results can inform resource sizing for k8s DB workloads
- 🔗 **Frontend MCP** → ERD diagrams usable in documentation pages

---

## Architecture

Follows the exact **Strategy + Registry pattern** used in your NestJS MCP server.

```
database-mcp/
├── src/
│   ├── index.ts                          ← Composition root (wiring only)
│   ├── handlers/
│   │   ├── tool-handler.interface.ts     ← IToolHandler contract
│   │   ├── prompt-handler.interface.ts   ← IPromptHandler contract
│   │   └── tools/
│   │       ├── query/
│   │       │   ├── analyze-query.handler.ts
│   │       │   ├── explain-query.handler.ts
│   │       │   ├── query-optimizer.handler.ts
│   │       │   └── slow-query-analyzer.handler.ts
│   │       ├── index/
│   │       │   ├── suggest-indexes.handler.ts
│   │       │   └── review-indexes.handler.ts
│   │       ├── schema/
│   │       │   ├── schema-designer.handler.ts
│   │       │   ├── schema-review.handler.ts
│   │       │   ├── erd-generator.handler.ts
│   │       │   ├── relationship-analyzer.handler.ts
│   │       │   └── normalization-checker.handler.ts
│   │       ├── migration/
│   │       │   └── generate-migration.handler.ts
│   │       ├── orm/
│   │       │   ├── typeorm-entity-generator.handler.ts
│   │       │   ├── prisma-schema-generator.handler.ts
│   │       │   └── sequelize-model-generator.handler.ts
│   │       ├── performance/
│   │       │   ├── deadlock-analyzer.handler.ts
│   │       │   ├── lock-analyzer.handler.ts
│   │       │   ├── partitioning-advisor.handler.ts
│   │       │   └── query-cost-estimator.handler.ts
│   │       ├── connections/
│   │       │   ├── connection-pool-analyzer.handler.ts
│   │       │   └── connection-leak-detector.handler.ts
│   │       ├── health/
│   │       │   ├── database-health-check.handler.ts
│   │       │   └── replication-analyzer.handler.ts
│   │       ├── security/
│   │       │   ├── security-review.handler.ts
│   │       │   └── pii-scanner.handler.ts
│   │       ├── docs/
│   │       │   ├── generate-data-dictionary.handler.ts
│   │       │   ├── generate-schema-docs.handler.ts
│   │       │   └── generate-api-db-mapping.handler.ts
│   │       ├── ops/
│   │       │   ├── production-incident-assistant.handler.ts
│   │       │   ├── archiving-advisor.handler.ts
│   │       │   └── data-retention-advisor.handler.ts
│   │       └── prompts/
│   │           ├── schema-design.handler.ts
│   │           ├── query-review.handler.ts
│   │           ├── incident.handler.ts
│   │           └── migration.handler.ts
│   ├── registry/
│   │   ├── tool.registry.ts              ← Same pattern as NestJS MCP
│   │   └── prompt.registry.ts
│   ├── rules/
│   │   ├── db-rules.ts                   ← Master DB rules (resource)
│   │   ├── query-rules.ts
│   │   ├── schema-rules.ts
│   │   └── performance-rules.ts
│   └── knowledge/
│       ├── mysql-patterns.ts             ← MySQL-specific knowledge base
│       ├── postgres-patterns.ts          ← PostgreSQL-specific knowledge base
│       ├── index-patterns.ts             ← Composite, partial, covering index patterns
│       ├── anti-patterns.ts              ← 50+ known anti-patterns catalogue
│       ├── pagination-patterns.ts        ← Cursor vs offset tradeoff knowledge
│       └── connection-patterns.ts        ← Pool sizing, leak detection, NestJS pooling rules
├── package.json
├── tsconfig.json
└── README.md
```

---

## Tools — Complete List (38 tools)

### 🔍 Query Intelligence (4 tools)

| Tool | Input | Output |
|------|-------|--------|
| `analyze_query` | SQL string + dialect | Anti-patterns detected, severity, fixes |
| `explain_query` | EXPLAIN output (text/JSON) | Human-readable root cause + index recommendations |
| `query_optimizer` | SQL + schema (optional) | Rewritten query + before/after comparison |
| `slow_query_analyzer` | Slow query log (paste) | Top offenders ranked + fix for each |

### 🗂️ Index Intelligence (2 tools)

| Tool | Input | Output |
|------|-------|--------|
| `suggest_indexes` | SQL queries or schema DDL | CREATE INDEX statements with rationale |
| `review_indexes` | Existing index list + DDL | Duplicate/unused/missing index report |

### 🏗️ Schema Intelligence (5 tools)

| Tool | Input | Output |
|------|-------|--------|
| `schema_designer` | Natural language requirements | DDL + ERD (Mermaid) + relationship map |
| `schema_review` | Existing DDL / schema | Review report with violations + fixes |
| `erd_generator` | DDL or schema description | Mermaid ER diagram ready to embed |
| `relationship_analyzer` | Table DDL or name list | Relationship map + cardinality + FK recommendations |
| `normalization_checker` | Table DDL | NF violations (1NF, 2NF, 3NF, BCNF) + fix SQL |

### 🔄 Migration Generation (1 tool)

| Tool | Input | Output |
|------|-------|--------|
| `generate_migration` | Change description + ORM choice (TypeORM/Prisma/Sequelize/raw SQL) + current schema | Ready-to-run migration file |

### 🧩 ORM Code Generation (3 tools)

| Tool | Input | Output |
|------|-------|--------|
| `typeorm_entity_generator` | DDL schema | TypeORM entity classes with decorators, relations |
| `prisma_schema_generator` | DDL schema | `schema.prisma` with models, relations, enums |
| `sequelize_model_generator` | DDL schema | Sequelize models with associations |

### ⚡ Performance & Concurrency (3 tools)

| Tool | Input | Output |
|------|-------|--------|
| `deadlock_analyzer` | Deadlock log / transaction code | Root cause + prevention strategy |
| `lock_analyzer` | Lock log / long-running queries | Blocking chain analysis + fix |
| `partitioning_advisor` | Table DDL + row count + query patterns | Partitioning strategy (range/list/hash) |

### 🔌 Connection Management (2 tools) — *NEW DOMAIN*

> The #1 silent killer of NestJS + Kubernetes deployments.

| Tool | Input | Output |
|------|-------|--------|
| `connection_pool_analyzer` | Pool config + `max_connections` + pod count | Pool sizing formula result, severity level, optimized config for Sequelize/TypeORM/Prisma |
| `connection_leak_detector` | NestJS service / repository code | Leak locations, missing rollbacks, per-request instantiation, severity, fix for each |

**Pool Sizing Formula (built-in rule):**
```
(max_connections - reserved_connections) ÷ pod_count = pool_size_per_instance

Example: (500 - 100) ÷ 20 pods = 20 connections per pod
```

**Severity Thresholds (built-in):**

| Connection Usage | Severity | Action |
|-----------------|----------|--------|
| < 70% | ✅ Healthy | Monitor |
| 70–84% | ⚠️ Warning | Review pool config |
| 85–94% | 🔴 High | Reduce pool size / scale DB |
| 95–99% | 🚨 Critical | Immediate action required |
| 100% | 💥 Incident | `Too many connections` — runbook triggered |

### 🏥 Health & Ops (4 tools)

| Tool | Input | Output |
|------|-------|--------|
| `database_health_check` | Schema stats / table sizes / index usage | Full health report with severity levels |
| `replication_analyzer` | Replication config + lag metrics | Root cause + fix + monitoring queries |
| `archiving_advisor` | Table DDL + retention requirements | Archive strategy + SQL |
| `data_retention_advisor` | Business context + table list | GDPR/compliance retention policy |

### 🔒 Security & Compliance (2 tools)

| Tool | Input | Output |
|------|-------|--------|
| `security_review` | Schema DDL + query samples | Injection risks, dangerous grants, missing constraints |
| `pii_scanner` | Schema DDL or column list | PII columns identified + masking/encryption recommendations |

### 📚 Documentation (3 tools)

| Tool | Input | Output |
|------|-------|--------|
| `generate_data_dictionary` | Schema DDL | Full markdown data dictionary |
| `generate_schema_docs` | Schema DDL | Human-readable schema documentation |
| `generate_api_db_mapping` | API endpoints + schema | API-to-DB query mapping matrix |

### 🚨 Production Ops (3 tools)

| Tool | Input | Output |
|------|-------|--------|
| `production_incident_assistant` | Incident description (CPU spike, slow queries, OOM, etc.) | Structured runbook: diagnose → fix → prevent |
| `review_system_design` | App requirements + scale targets | Schema strategy, scaling risks, caching plan, indexing + transaction strategy |
| `nestjs_repository_reviewer` | Repository / service TypeScript code | N+1 detection, missing transactions, unsafe patterns, optimization suggestions |

### 🔀 Schema Lifecycle (2 tools) — *NEW*

| Tool | Input | Output |
|------|-------|--------|
| `compare_schema` | Current DDL + desired DDL | Diff report: added/removed tables, columns, indexes + ordered migration plan |
| `workload_analyzer` | Collection of SQL queries (log dump) | Ranked query costs, common bottlenecks, shared index recommendations |

### 💰 Query Cost (1 tool) — *NEW*

| Tool | Input | Output |
|------|-------|--------|
| `query_cost_estimator` | SQL query + dialect | Estimated rows scanned, index usage prediction, risk level (Low/Medium/High/Critical) |

### 💳 Transactions (1 tool) — *NEW*

| Tool | Input | Output |
|------|-------|--------|
| `transaction_advisor` | Business workflow description | Transaction boundaries, rollback strategy, isolation level recommendation, locking considerations |

### 📝 Prompts (4 prompts) — *like NestJS MCP*

| Prompt | Purpose |
|--------|---------|
| `schema-design` | Guided schema design conversation |
| `query-review` | Guided query optimization session |
| `incident-response` | Structured production incident triage |
| `migration-planner` | Step-by-step migration planning |

### 📦 Resources (8 resources)

| Resource URI | Description |
|--------------|-------------|
| `db-pro://rules` | Full DB rules (query + schema + performance) |
| `db-pro://anti-patterns` | 50+ anti-pattern catalogue |
| `db-pro://mysql-vs-postgres` | MySQL vs PostgreSQL differences cheat sheet |
| `db-pro://schema-patterns` | Common schema design patterns (soft delete, audit trail, multi-tenant, etc.) |
| `db-pro://index-recipes` | Index design best practices (composite, partial, covering, hash vs B-tree) |
| `db-pro://transaction-patterns` | Transaction management patterns (isolation levels, locking, saga, outbox) |
| `db-pro://production-runbooks` | Production troubleshooting guides for common incidents |
| `db-pro://connection-guide` | Pool sizing formula, severity levels, NestJS pooling rules, leak patterns, incident runbook |

---

## Built-In Design Patterns (Knowledge Base — `src/knowledge/patterns/`)

These are pre-built, ready-to-generate schema patterns that tools like `schema_designer` and `nestjs_repository_reviewer` can apply directly:

| Pattern | Description | Tools That Use It |
|---------|-------------|-------------------|
| **Soft Delete** | `deleted_at TIMESTAMP NULL` + paranoid index | `schema_designer`, `schema_review`, `normalization_checker` |
| **Audit Trail** | `created_by`, `updated_by`, `deleted_by` FK columns | `schema_designer`, `security_review` |
| **Multi-Tenant** | `tenant_id UUID NOT NULL` + composite indexes | `schema_designer`, `review_system_design`, `pii_scanner` |
| **Outbox Pattern** | `outbox` table for reliable event publishing (Debezium/CDC ready) | `transaction_advisor`, `review_system_design` |
| **Saga Pattern** | Distributed transaction with compensating transactions | `transaction_advisor`, `review_system_design` |
| **Event Sourcing** | Append-only `events` table + `snapshots` table | `schema_designer`, `review_system_design` |

---

## Knowledge Base (The Secret Sauce)

This is what separates this MCP from a generic AI answer. Each module in `src/knowledge/` is a
curated, structured knowledge base that the tool handlers inject into their prompts:

### `anti-patterns.ts`
- `SELECT *` usage
- `OFFSET` pagination on large datasets
- Functions on indexed columns in WHERE (non-sargable)
- N+1 query patterns from ORM (eager loading not configured)
- Missing `deleted_at` index on paranoid tables
- Unbounded queries (no LIMIT)
- Implicit type casting in JOINs
- Over-indexing write-heavy tables
- Using `ENUM` for extensible status columns (use lookup table instead)
- Missing FK indexes
- `SERIALIZABLE` isolation applied globally (deadlock factory)
- 2PC (two-phase commit) across microservices (avoid — use Saga/Outbox)
- Missing idempotency keys on payment/order tables
- Missing optimistic locking (`version` column) for concurrent updates
- Long-running transactions holding locks
- ... (50+ total)

### `index-patterns.ts`
- Composite index column ordering rules (selectivity-first)
- Covering index patterns for avoiding lookups
- Partial indexes for soft-deleted tables
- Hash vs B-tree index selection
- Full-text index patterns

### `pagination-patterns.ts`
- Cursor pagination (keyset) implementation
- UUID cursor encoding strategies
- Composite cursor for multi-column ordering
- Comparison of OFFSET vs cursor performance

### `mysql-patterns.ts` / `postgres-patterns.ts`
- EXPLAIN output format differences
- JSON operator support
- Index types available
- Lock behavior differences
- Specific optimization hints per dialect

### `connection-patterns.ts` ← *NEW*

This module is injected into both `connection_pool_analyzer` and `connection_leak_detector`:

**Pool Sizing Rules:**
- Formula: `(max_connections - reserved) ÷ pods = pool_per_instance`
- Always reserve 10–20% connections for superuser/admin access
- Account for k8s HPA — pool must be safe at `maxReplicas`, not just current
- Idle connections still hold a slot — set `idle` timeout aggressively

**NestJS ORM Pooling Best Practices:**
```ts
// ✅ Sequelize — correct pool config
pool: { max: 20, min: 5, acquire: 30000, idle: 10000 }

// ✅ TypeORM — correct connection limit
extra: { connectionLimit: 20 }

// ✅ Prisma — singleton pattern (CRITICAL)
// One shared PrismaClient per process — never instantiate per request

// ❌ Prisma anti-pattern (connection leak)
new PrismaClient() // inside a service method or request handler
```

**Leak Detection Patterns:**
- `new PrismaClient()` inside service methods (creates new pool per call)
- Missing `try/catch/finally` around transaction blocks (no rollback)
- Missing `await` on query inside transaction (commits before completion)
- Repository class instantiated per-request instead of injected as singleton
- Connection not released after error in raw query
- Long-running queries inside transactions (holds connection slot)

**Connection Incident Runbook (9 steps):**
1. Check active connection count vs `max_connections`
2. Review pool configuration vs pod count
3. Review recent deployments (new service version / HPA scale-up)
4. Check for connection leaks (missing releases)
5. Analyze long-running queries holding connections
6. Review lock contention (locks = held connections)
7. Review autoscaling events (sudden pod count increase)
8. Review database `max_connections` limits
9. Generate remediation plan (fix config / add connection guard / restart pods)

---

## Cross-MCP Collaboration Design

### With NestJS MCP *(Primary Integration)*

```
── Flow 1: Greenfield Development ──
User: "Design a food delivery app schema"
  → database-mcp: schema_designer           → DDL + Mermaid ERD
  → database-mcp: typeorm_entity_generator  → TypeORM entities
  → nestjs-mcp: get_code(module)            → Full NestJS feature module

── Flow 2: Code Review ──
User: "Review my UserRepository for performance issues"
  → database-mcp: nestjs_repository_reviewer → N+1, missing transactions, unsafe patterns
  → nestjs-mcp: get_code(module)             → Fixed implementation

── Flow 3: Transaction Design ──
User: "Design transaction for order + payment"
  → database-mcp: transaction_advisor   → Isolation level + locking plan
  → nestjs-mcp: get_code(module)        → TypeORM transaction implementation

── Flow 4: Connection Audit ──  ← NEW
User: "We get 'Too many connections' after HPA scales to 20 pods"
  → database-mcp: connection_pool_analyzer  → Pool size formula + Sequelize/TypeORM config
  → database-mcp: connection_leak_detector  → Leak locations in service code
  → nestjs-mcp: get_code(module)           → Fixed repository with correct pool usage
```

### With Helm MCP *(Connection-Aware)*
`connection_pool_analyzer` outputs the optimal `pool_size_per_instance` which feeds directly into
your Helm values as `DB_POOL_MAX` env var — ensuring pool config is always correct at any replica count:
```yaml
# helm values — driven by database-mcp output
env:
  DB_POOL_MAX: "20"        # (500 - 100) ÷ 20 pods
  DB_POOL_MIN: "5"
  DB_POOL_IDLE: "10000"
```

### With Frontend MCP
`erd_generator` produces Mermaid diagrams that the Frontend MCP can embed in documentation pages.

---

## Tech Stack

```json
{
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.12.0",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0",
    "ts-node": "^10.9.2"
  }
}
```

**No database driver needed in v1** — pure knowledge reasoning. This makes the server lightweight,
fast, and usable without any DB credentials.

---

## Proposed Changes

### [NEW] `database-mcp/` (full new project)

#### [NEW] package.json
Standard package with `@modelcontextprotocol/sdk` + `zod`, ESM modules, matching your existing pattern.

#### [NEW] tsconfig.json
ESM-compatible, same as nestjs-mcp.

#### [NEW] src/index.ts
Composition root — wires all registries. Zero business logic, follows OCP.

#### [NEW] src/handlers/tool-handler.interface.ts
Same `IToolHandler` interface as nestjs-mcp (copy + adapt).

#### [NEW] src/registry/tool.registry.ts + prompt.registry.ts
Same Registry pattern as nestjs-mcp.

#### [NEW] src/knowledge/*.ts (5 files)
Curated knowledge bases — the core intellectual value of this MCP.

#### [NEW] src/rules/db-rules.ts
Master rules resource (exposed via `db-pro://rules`).

#### [NEW] src/knowledge/connection-patterns.ts
Pool sizing formula, severity thresholds, NestJS ORM pooling rules, leak detection patterns, 9-step incident runbook.

#### [NEW] src/handlers/tools/connections/ (2 handler files)
`connection-pool-analyzer.handler.ts` + `connection-leak-detector.handler.ts`

#### [NEW] src/handlers/tools/**/*.ts (38 handler files total)
One file per tool, grouped by domain folder. Each handler is self-contained.

---

## 📅 3-Phase Build Roadmap

### Phase 1 — Core Pack (Daily-Use Tools)
*Build first. These are the highest-ROI tools for everyday development.*

| # | Tool | Domain | Note |
|---|------|--------|------|
| 1 | `analyze_query` | Query | |
| 2 | `query_optimizer` | Query | |
| 3 | `suggest_indexes` | Index | |
| 4 | `schema_designer` | Schema | |
| 5 | `schema_review` | Schema | |
| 6 | `erd_generator` | Schema | |
| 7 | `generate_migration` | Migration | |
| 8 | `transaction_advisor` | Transaction | |
| 9 | `security_review` | Security | |
| 10 | `typeorm_entity_generator` | ORM | |
| 11 | `prisma_schema_generator` | ORM | |
| 12 | `sequelize_model_generator` | ORM | |
| 13 | `nestjs_repository_reviewer` | Ops/Cross-MCP | |
| 14 | `connection_pool_analyzer` | Connections | ⬆️ Promoted from Phase 2 |
| 15 | `connection_leak_detector` | Connections | 🆕 New tool |

**15 tools** + 4 prompts + 8 resources + 6 design patterns + connection knowledge base

---

### Phase 2 — Performance Pack
*Add after Phase 1 is stable.*

| # | Tool | Domain |
|---|------|--------|
| 16 | `explain_query` | Query |
| 17 | `slow_query_analyzer` | Query |
| 18 | `query_cost_estimator` | Query |
| 19 | `workload_analyzer` | Query |
| 20 | `review_indexes` | Index |
| 21 | `compare_schema` | Schema Lifecycle |
| 22 | `deadlock_analyzer` | Performance |
| 23 | `lock_analyzer` | Performance |

---

### Phase 3 — Advanced Ops Pack
*Build when ready for production-grade DBA features.*

| # | Tool | Domain |
|---|------|--------|
| 24 | `database_health_check` | Health |
| 25 | `replication_analyzer` | Health |
| 26 | `partitioning_advisor` | Performance |
| 27 | `archiving_advisor` | Ops |
| 28 | `data_retention_advisor` | Ops |
| 29 | `production_incident_assistant` | Ops |
| 30 | `review_system_design` | Ops |
| 31 | `relationship_analyzer` | Schema |
| 32 | `normalization_checker` | Schema |
| 33 | `pii_scanner` | Security |
| 34 | `generate_data_dictionary` | Docs |
| 35 | `generate_schema_docs` | Docs |
| 36 | `generate_api_db_mapping` | Docs |

---

## Open Questions

> [!IMPORTANT]
> **Q1 — Starting scope:** Phase 1 now has **15 tools** (including the 2 connection tools). Ready to start building?
>
> **Phase 1 (Recommended):** 15 Core tools + 4 prompts + 8 resources + connection knowledge base
> **All at once:** All 36 tools

> [!IMPORTANT]
> **Q2 — Database-mcp folder:** The `/Users/happy/workspace/mcp/database-mcp` directory already exists (it's empty apart from git init). Should we build inside it?

> [!NOTE]
> **Q3 — Knowledge depth:** The `knowledge/` files are the most powerful part. Should I embed deep, curated rules (e.g., 50+ anti-patterns, MySQL vs Postgres quirks) or keep them shorter and expand later?

---

## Verification Plan

### Automated
```bash
# Build check
cd /Users/happy/workspace/mcp/database-mcp && npm run build

# Inspector test
npx @modelcontextprotocol/inspector node dist/index.js
```

### Manual Verification
1. Test `analyze_query` with a known bad query (`SELECT * ... OFFSET 10000`)
2. Test `schema_designer` with "design a food delivery app schema"
3. Test `typeorm_entity_generator` + NestJS MCP cross-tool flow
4. Test `connection_pool_analyzer` with `max_connections=500, reserved=100, pods=20` → expect `pool=20`
5. Test `connection_leak_detector` with Prisma service that does `new PrismaClient()` per method
6. Test `production_incident_assistant` with "Too many connections after HPA scaled to 20 pods"
7. Verify all tools list correctly in the Cursor MCP config
