# Architectural Decisions Log

> **Purpose:** Human-readable record of major design choices.  
> **Access:** All agents can READ, only Antigravity can WRITE.

---

## 2026-01-25: Shared RAM Architecture Established

**Decision:** Implemented tiered context management (L0-L3) with `context.json` as machine-readable state.

**Rationale:** 
- Antigravity's session memory is ephemeral
- `PROJECT_CONTEXT.md` alone is not structured enough for CLI parsing
- `context.json` provides typed, queryable state

**Alternatives Considered:**
1. SQLite local database (rejected: overkill for current scale)
2. MCP server (deferred: requires additional infrastructure)

---

## 2026-01-24: CLI as Independent Auditor

**Decision:** Use Gemini CLI to verify Antigravity's implementations against database schema.

**Rationale:**
- Reduces single-point-of-failure risk
- CLI operates without IDE dependencies
- Provides "second opinion" on code quality

**Result:** CLI identified missing `archive` in Categories, which was then fixed.

---

## 2026-01-24: Worker-First Architecture

**Decision:** All business logic lives in `worker/src/services/`, not `app/api/`.

**Rationale:**
- Next.js API routes deprecated (returning 410)
- Worker is edge-ready (Cloudflare compatible)
- Separation of concerns: Frontend = UI, Worker = Logic
