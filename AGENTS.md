# Agent instructions — Discord Farm Bot

## English-only

All user-facing bot text, slash command names/descriptions, button labels, embed/container copy, and log messages shown to operators must be **English**. Repository documentation and code comments are **English**. Do not add Portuguese to the bot or repo.

## Purpose

Monitor Hive Phones (`GET /auto/api/ui/attention` with PhoneHub session), diff errors, post alerts to Discord with mentions from `/farm-panel` rules, and handle persistent buttons (`Resolved`, `Snooze`, `Open in Hive`).

## Stack

- TypeScript, Node 24+, discord.js ^14.28
- Postgres online (`postgres` / postgres.js, Neon or Supabase via `DATABASE_URL`), Zod, Pino, Vitest, Biome, tsx

## Anti-bug checklist (every PR / review)

1. Acknowledge interactions within 3s; `deferUpdate` / `deferReply` before slow work.
2. Persistent buttons: global `interactionCreate` router by `customId`; no collectors for long-lived alerts.
3. State changes: compare-and-swap in Postgres; losers get ephemeral English feedback.
4. State in DB only; idempotent startup (no duplicate pollers or alert spam).
5. `process.on('unhandledRejection')` log; `uncaughtException` exit for supervisor restart; graceful `SIGTERM`.
6. Poller: no overlapping runs, request timeouts, exponential backoff; single "Hive is unreachable" notice.
7. `allowedMentions` explicit; never `@everyone`; minimal intents (`Guilds`).
8. Re-check permissions on every panel interaction (`ManageGuild` or configured admin role).

## Agent allocation (planning)

When planning a **build** (Plan mode, `planner-opus`, or `planner-grok`):

1. Add an **Agent allocation** section: how many implementers, why, waves, and file **Owns** map.
2. Default **1** implementer; max **4** parallel only if file ownership is disjoint.
3. Shared files (`package.json`, `src/index.ts`, command registry, migrations, `TASKS.md`, `PROGRESS.md`) have one owner or orchestrator merge at end of wave.
4. Each task in `TASKS.md` includes `Wave`, `Owns`, `Depends on`, `Risk`.
5. Review per front (reviewer); verify once per wave (verifier).

See `.cursor/skills/task-planning/SKILL.md`.

## Workflow

| Agent                           | Role                                                                    |
| ------------------------------- | ----------------------------------------------------------------------- |
| `planner-opus` / `planner-grok` | Create/update tasks in `TASKS.md`                                       |
| `implementer`                   | Implement; write `docs/handoffs/T-XXX.md`                               |
| `reviewer`                      | Read-only review; Grok for `Risk: high` if orchestrator overrides model |
| `verifier`                      | `npm run typecheck`, `npm test`; move task to Done                      |

Shared spec: `docs/shared-spec.md`.

## Custom IDs

Format: `hive:action:alertId` (example). Namespace `hive`.
