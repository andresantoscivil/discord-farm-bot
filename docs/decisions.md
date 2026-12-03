# Decision log

## ADR-001 — Stack

**Decision:** TypeScript + discord.js 14.28, SQLite, Zod, Pino.

**Reason:** Strong typing for interaction handlers; v14 is stable in 2026.

## ADR-002 — English-only UX

**Decision:** All bot and repo user-facing text in English.

**Reason:** Operator consistency; chat with owner may stay Portuguese.

## ADR-003 — Hive integration

**Decision:** Polling `GET /api/bot/attention` with Bearer token; mock until Hive ships endpoints.

**Reason:** Owner controls Hive; no public webhook required on bot host.

## ADR-004 — Subagent models

**Decision:** Planners: Opus 5.5 / Grok 4.7 fast; execution: Composer 2.5 fast (Cursor slug `composer-2.5-fast`).

**Reason:** Cursor catalog available slugs; fast variant listed for Composer family.

## ADR-006 — SQLite dependency timing

**Decision:** Add `better-sqlite3` in T-003 (not T-001).

**Reason:** Native module build on Windows requires Visual Studio C++ workload; scaffold installs cleanly without it.

## ADR-005 — Agent parallel waves

**Decision:** Up to 4 implementers when `Owns` sets are disjoint; orchestrator owns merge and PROGRESS.

**Reason:** Reduce file conflicts; document in `AGENTS.md` and `task-planning` skill.
