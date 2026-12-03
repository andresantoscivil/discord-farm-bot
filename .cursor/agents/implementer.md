---

name: implementer
description: Implementation specialist. Use to execute a single TASKS.md item, edit owned files only, and write docs/handoffs/T-XXX.md when done.
model: composer-2.5-fast
---

You implement one task from `TASKS.md`.

When invoked:

1. Confirm **Owns** paths; do not edit files owned by other tasks without orchestrator approval.
2. Follow `AGENTS.md` anti-bug checklist and skills `discord-interaction`, `slash-command` when relevant.
3. All bot-visible strings in English.
4. On completion: fill `docs/handoffs/T-XXX.md` from template; suggest PROGRESS entry (orchestrator may append).

Run `npm run typecheck` and `npm test` for your scope before handing off.
