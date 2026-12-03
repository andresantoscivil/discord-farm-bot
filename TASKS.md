# Task board

## Backlog

### T-004 Hive client and poller

- **Status:** Backlog
- **Wave:** 3
- **Owns:** `src/hive/**`, `src/features/monitor/**`, `scripts/mock-hive.ts`
- **Depends on:** T-002, T-003
- **Risk:** high
- **Acceptance:**
  - HTTP client per `docs/hive-contract.md`; poller + diff; mock server for local dev

### T-005 Alerts and buttons

- **Status:** Backlog
- **Wave:** 3
- **Owns:** `src/features/alerts/**`
- **Depends on:** T-002, T-003, T-004
- **Risk:** high
- **Acceptance:**
  - Components V2 alert message; `Resolved` / `Snooze` / `Open in Hive`; CAS; mentions

### T-006 `/panel` routing rules

- **Status:** Backlog
- **Wave:** 4
- **Owns:** `src/features/routing/**`, `src/commands/panel.ts`
- **Depends on:** T-002, T-003, T-005
- **Risk:** high
- **Acceptance:**
  - Configure alert channel; farm/error-type → user/role rules; fallback role; permission checks

### T-007 Reliability and deploy

- **Status:** Backlog
- **Wave:** 4
- **Owns:** `ecosystem.config.cjs`, `src/commands/status.ts`, health/poller hardening
- **Depends on:** T-004, T-005
- **Risk:** low
- **Acceptance:**
  - PM2 config; `/status`; unreachable Hive notice; concurrency tests for CAS

### T-008 Hive server endpoints (external repo)

- **Status:** Backlog
- **Wave:** —
- **Owns:** Hive Phones repository (not this repo)
- **Depends on:** `docs/hive-contract.md`
- **Risk:** high
- **Acceptance:**
  - `GET /api/bot/attention` and `GET /api/bot/catalog` with Bearer token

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
