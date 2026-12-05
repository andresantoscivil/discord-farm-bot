# Decision log

## ADR-001 — Stack

**Decision:** TypeScript + discord.js 14.28, hosted Postgres, Zod, Pino.

**Reason:** Strong typing for interaction handlers; v14 is stable in 2026.

## ADR-002 — English-only UX

**Decision:** All bot and repo user-facing text in English.

**Reason:** Operator consistency; chat with owner may stay Portuguese.

## ADR-003 — Hive integration

**Decision:** Poll `GET /auto/api/ui/attention` on PhoneHub with `hub_session` from `POST /api/login` (`HIVE_USERNAME` / `HIVE_PASSWORD`). Map red `items` to Discord alerts; treat `items` + `other` as still open for auto-resolve.

**Reason:** Live Needs attention API is documented; no separate bot Bearer endpoint. Session cookie matches the automation panel.

## ADR-004 — Subagent models

**Decision:** Planners: Opus 5.5 / Grok 4.7 fast; execution: Composer 2.5 fast (Cursor slug `composer-2.5-fast`).

**Reason:** Cursor catalog available slugs; fast variant listed for Composer family.

## ADR-006 — SQLite dependency timing (superseded)

**Decision:** Replaced local SQLite with hosted Postgres in the GitHub + online DB milestone.

**Reason:** Bot runs 24/7 off-machine; state must not live on a single VM disk file. Tests use PGlite in Vitest.

## ADR-007 — Hosted Postgres

**Decision:** Production uses `DATABASE_URL` with `postgres` (postgres.js). Schema in `src/db/migrations/001_init.sql`. Vitest uses `@electric-sql/pglite` via `tests/helpers/pglite-sql.ts`.

**Reason:** User chose Neon/Supabase; repository code repo on GitHub at `nathaliacardosovca/discord-farm-bot` (private).

## ADR-005 — Agent parallel waves

**Decision:** Up to 4 implementers when `Owns` sets are disjoint; orchestrator owns merge and PROGRESS.

**Reason:** Reduce file conflicts; document in `AGENTS.md` and `task-planning` skill.
