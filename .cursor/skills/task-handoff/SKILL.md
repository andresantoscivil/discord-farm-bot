---

name: task-handoff
description: Protocol for TASKS.md status, PROGRESS.md entries, and docs/handoffs/T-XXX.md. Use when an implementer finishes a task or orchestrator merges a wave.
---

# Task handoff

## Status flow

`Backlog` → `In Progress` → `In Review` → `Done`

- Implementer sets **In Progress** when starting.
- After handoff file written → **In Review**.
- Verifier passes → orchestrator sets **Done**.

## PROGRESS.md

Append only (never rewrite history):

```markdown
## YYYY-MM-DD HH:mm UTC — implementer — T-00N

- **Done:** ...
- **Next:** ...
```

## Handoff file

Create `docs/handoffs/T-00N.md` from `docs/handoffs/_TEMPLATE.md`:

- List files changed
- Check acceptance boxes
- Document verify commands and known gaps

## Orchestrator merge

After parallel implementers:

- Single writer for `PROGRESS.md` and git commit
- Reviewer checks cross-file consistency (names, English, spec)
