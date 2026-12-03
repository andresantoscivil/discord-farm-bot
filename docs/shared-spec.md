# Shared build spec (Wave 0)

Used by all implementers in parallel. Do not deviate without orchestrator approval.

## Subagent names (`.cursor/agents/`)

| File              | `name`         | `model`                 |
| ----------------- | -------------- | ----------------------- |
| `planner-opus.md` | `planner-opus` | `claude-opus-5-5-xhigh` |
| `planner-grok.md` | `planner-grok` | `grok-4.7-xhigh-fast`   |
| `implementer.md`  | `implementer`  | `composer-2.5-fast`     |
| `reviewer.md`     | `reviewer`     | `composer-2.5-fast`     |
| `verifier.md`     | `verifier`     | `composer-2.5-fast`     |

`reviewer`: `readonly: true`. High-risk tasks: orchestrator may launch reviewer with `grok-4.7-xhigh-fast`.

## Skills (`.cursor/skills/<name>/SKILL.md`)

- `task-planning` — break builds into tasks, agent allocation heuristics
- `task-handoff` — TASKS.md / PROGRESS.md / `docs/handoffs/T-XXX.md`
- `discord-interaction` — buttons, defer, CAS, persistent `customId`
- `slash-command` — slash commands, deploy

Folder name MUST match `name` in frontmatter.

## Language

- All bot user-facing strings, commands (`/panel`, `/status`), buttons, logs: **English**
- All repo artifacts (code, comments, commits, AGENTS.md, TASKS.md, docs): **English**
- Chat with user may be Portuguese

## TASKS.md task card format

```markdown
### T-00N Title

- **Status:** Backlog | In Progress | In Review | Done
- **Wave:** 0 | 1 | 2 | ...
- **Owns:** path/globs only this task edits
- **Depends on:** T-00M or none
- **Risk:** low | high
- **Acceptance:**
  - bullet criteria
```

## PROGRESS.md entry format

```markdown
## YYYY-MM-DD HH:mm UTC — agent-name — T-00N

- **Done:** ...
- **Next:** ...
- **Notes:** optional
```

## Handoff file

`docs/handoffs/T-00N.md` from `docs/handoffs/_TEMPLATE.md` when implementer finishes.

## Discord bot conventions

- `customId`: `namespace:action:id` (max 100 chars)
- Persistent UI: global `interactionCreate`, no collectors for alerts
- DB state transitions: compare-and-swap (`UPDATE ... WHERE status = ?`)
- Interactions: acknowledge within 3s (`deferUpdate` / `deferReply` before I/O)

## Initial backlog IDs

T-001 through T-008 as defined in `TASKS.md`.
