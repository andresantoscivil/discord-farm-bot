# Architecture

## Overview

Discord bot polls Hive Phones for attention items, diffs against last snapshot, creates/updates/resolves alerts in SQLite, posts Components V2 messages to a configured channel, and routes mentions via guild rules from `/panel`.

## Data flow

```mermaid
flowchart LR
  Hive["Hive GET /api/bot/attention"] --> Poller
  Poller --> Diff
  Diff --> AlertService
  AlertService --> DB[(SQLite)]
  AlertService --> Routing
  AlertService --> DiscordMsg["Discord message + buttons"]
  DiscordMsg --> Router["interactionCreate"]
  Router --> AlertService
```

## Alert lifecycle

- `open` → `silenced` (until `silenced_until`) → `open`
- `open` → `resolved`
- If item reappears after resolve + grace window → new alert (optional link to prior)

## Modules

| Path                   | Responsibility                   |
| ---------------------- | -------------------------------- |
| `src/core`             | Client, logger, errors, shutdown |
| `src/config`           | Zod env                          |
| `src/interactions`     | Router, customId parse, buttons  |
| `src/commands`         | `/panel`, `/status`              |
| `src/features/monitor` | Poller, diff                     |
| `src/features/alerts`  | Alert service, views             |
| `src/features/routing` | Rules, panel UI                  |
| `src/hive`             | API client, schemas              |
| `src/db`               | Migrations, repositories         |

## Tables (initial)

- `alerts` — fingerprint, status, discord message ids, snooze, resolved_by
- `routing_rules` — match farm / error type → discord user or role
- `guild_settings` — alert channel, fallback role, admin role
- `alert_events` — audit button clicks

## Operations

- PM2 via `ecosystem.config.cjs`
- Mock Hive: `npm run mock:hive`

See `AGENTS.md` for interaction and reliability rules.
