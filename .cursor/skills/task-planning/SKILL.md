---

name: task-planning
description: Break builds into TASKS.md tasks with agent allocation, waves, Owns map, and Risk. Use when planning a build in Plan mode or via planner-opus/planner-grok.
---

# Task planning

## When to use

- New feature slice or milestone ("build")
- Refactors touching multiple modules
- User asks to plan before implementing

## Agent allocation (required section in plan)

1. Count disjoint file ownership sets → number of parallel implementers (1–4).
2. If tasks share `src/index.ts`, command registry, or migrations → **one** owner or orchestrator merge wave.
3. Document **waves**: wave N starts when dependencies complete.
4. Each implementer prompt must include: task ID, acceptance, **Owns**, **Do not touch**, link to `docs/shared-spec.md`.

### Heuristics

| Situation                                  | Agents                          |
| ------------------------------------------ | ------------------------------- |
| Single module, <5 files                    | 1                               |
| Docs + agents + scaffold (no shared files) | up to 3 parallel                |
| DB + features both touch `index.ts`        | 1 implementer, sequential tasks |

## TASKS.md fields

Always set: **Status**, **Wave**, **Owns**, **Depends on**, **Risk**, **Acceptance**.

## Risk: high

Flag when touching: CAS/concurrency, poller, secrets/tokens, permission checks, Components V2 + buttons.

High-risk review: orchestrator launches `reviewer` with `grok-4.7-xhigh-fast`.

## Planners

Both `planner-opus` and `planner-grok` must output identical TASKS.md structure (English).
