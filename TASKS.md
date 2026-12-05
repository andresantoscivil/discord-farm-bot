# Task board

## Backlog

### T-008 Hive server endpoints (external repo)

- **Status:** Cancelled
- **Wave:** —
- **Notes:** Superseded by T-009 — bot uses live PhoneHub UI API ([docs/needs-attention-api.md](docs/needs-attention-api.md)). No custom Bearer routes required.

## In Progress

_(none)_

## In Review

_(empty)_

## Done

### T-001 Scaffold

- **Status:** Done
- **Wave:** 1
- **Handoff:** `docs/handoffs/T-001.md`

### T-002 Core Discord client

- **Status:** Done
- **Wave:** 2
- **Handoff:** `docs/handoffs/T-002.md`

### T-003 Database

- **Status:** Done
- **Wave:** 2
- **Handoff:** `docs/handoffs/T-003.md`

### T-004 Hive client and poller

- **Status:** Done
- **Wave:** 3
- **Owns:** `src/hive/**`, `src/features/monitor/**`, `scripts/mock-hive.ts`
- **Depends on:** T-002, T-003
- **Risk:** high
- **Handoff:** `docs/handoffs/T-004.md`

### T-005 Alerts and buttons

- **Status:** Done
- **Wave:** 3
- **Owns:** `src/features/alerts/**`
- **Depends on:** T-002, T-003, T-004
- **Risk:** high
- **Handoff:** `docs/handoffs/T-005.md`

### T-006 `/panel` routing rules

- **Status:** Done
- **Wave:** 4
- **Owns:** `src/features/routing/**`, `src/commands/panel.ts`
- **Depends on:** T-002, T-003, T-005
- **Risk:** high
- **Handoff:** `docs/handoffs/T-006.md`

### T-007 Reliability and deploy

- **Status:** Done
- **Wave:** 4
- **Owns:** `ecosystem.config.cjs`, `docs/deploy-vps.md`, `src/commands/status.ts`
- **Depends on:** T-004, T-005
- **Risk:** low
- **Handoff:** `docs/handoffs/T-007.md`

### T-009 Live PhoneHub attention

- **Status:** Done
- **Wave:** 5
- **Owns:** `src/hive/**`, `src/config/env.ts`, poller/alerts, scripts, docs
- **Depends on:** T-004, T-005
- **Risk:** high
- **Handoff:** `docs/handoffs/T-009.md`

### T-010 Monitoring baseline + farm-oldproblems

- **Status:** Done
- **Wave:** 6
- **Owns:** `src/db/migrations/003_*`, baseline repo, `src/features/alerts/service.ts`, `src/commands/old-problems.ts`, slash deploy
- **Depends on:** T-009
- **Risk:** high
- **Handoff:** `docs/handoffs/T-010.md`

### T-011 Classifier engine

- **Status:** Done
- **Wave:** 7A
- **Handoff:** `docs/handoffs/T-011.md`

### T-012 Classification storage

- **Status:** Done
- **Wave:** 7B
- **Handoff:** `docs/handoffs/T-012.md`

### T-013 Mentions, reminders, wiring

- **Status:** Done
- **Wave:** 7C
- **Handoff:** `docs/handoffs/T-013.md`