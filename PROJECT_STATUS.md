# Project status — Discord Farm Bot

**Last updated:** 2026-12-05 (America/Sao_Paulo)  
**GitHub:** https://github.com/andresantoscivil/discord-farm-bot  
**Branch:** `master` (push this doc + code before switching machines)

---

## What it is

TypeScript Discord bot (Node 24+, discord.js 14) that polls Hive PhoneHub **Needs attention** (`GET /auto/api/ui/attention` with session login), diffs open items against Postgres, classifies alerts into groups **G1–G5**, posts CV2 alert cards with mentions and persistent buttons (`Resolved`, `Snooze`, `Open in Hive`). State lives in **Postgres** (`DATABASE_URL`); migrations run on boot.

English-only user-facing strings (`AGENTS.md`).

---

## Feature snapshot (production-ready path)

| Area | Status |
| --- | --- |
| PhoneHub login + attention fetch | Done (T-009) |
| Poller, diff, unreachable notice | Done (T-004) |
| Alert post/edit, CAS buttons, snooze | Done (T-005) |
| `/farm-panel` channel, rules, roles, people | Done (T-006+) |
| Monitoring baseline (no flood on first tick) | Done (T-010) |
| Classifier G1–G5 + reminders + incidents | Done (T-011–T-013) |
| Group-based mentions (`set-person` modal) | Done |
| `/farm-repost-alert` (test mentions) | Done (not on TASKS board) |
| `/farm-analytics` | Done |
| PM2 / VPS notes | `docs/deploy-vps.md` |

**Task board:** all listed tasks **Done** through T-013. Backlog empty except cancelled T-008.

---

## Slash commands

| Command | Purpose |
| --- | --- |
| `/farm-panel` | Alert channel, fallback/admin roles, routing rules, `set-person` / `remove-person` |
| `/farm-status` | Bot, DB, poller health |
| `/farm-oldproblems` | Ephemeral list of live red items (`attention_id` = `#` in list) |
| `/farm-repost-alert` | Post one open item to alert channel to verify mentions |
| `/farm-analytics` | Incident stats (optional user filter) |

After pull on a new machine: `npm run deploy:commands` (needs `DISCORD_GUILD_ID` for guild-only deploy).

---

## Alert groups (classifier → mention roster)

Mentions = users registered in **`/farm-panel set-person`** for matching group (+ legacy farm/error rules + fallback role). Classifier picks group per item; see `src/features/classify/classify.ts` and `docs/handoffs/T-011.md`.

| UI / group key | When |
| --- | --- |
| **G1 Posting** | `run_failed`, `unknown_post`, story share, failed twice |
| **G2 Matt / Chris / Boxes** | Connectivity (offline, USB/ADB, weak network) by phone tag / house |
| **G3 Account** | Blocked/gone, locked/suspended/banned, IG “confirm real person” |
| **G4 Other** | Proxy, storage, API cap, late post, typing keyboard, misc |
| **G5 Media** | `media_failed` |

**Priority:** G3 → G2 → G1 → G5 → G4.  
Roster changes apply on **next** post/reminder/repost — **no bot restart** required.

---

## Database migrations

Applied in order under `src/db/migrations/` (through **007** `guild_people` / group members simplification).  
Do not copy `.env`; use the same Neon/Supabase `DATABASE_URL` on the other PC for continuity.

---

## New machine setup

1. Clone: `git clone https://github.com/andresantoscivil/discord-farm-bot.git`
2. `cd discord-farm-bot && npm install`
3. Copy `.env.example` → `.env` and fill:
   - `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID`
   - `HIVE_BASE_URL`, `HIVE_USERNAME`, `HIVE_PASSWORD`
   - `DATABASE_URL` (hosted Postgres)
4. `npm run check:env` (optional)
5. `npm run deploy:commands`
6. **One** process: `npm start` (script stops duplicate local bot processes on Windows)
7. Verify: `/farm-status`, `/farm-panel view`, optional `npm run smoke:hive-api`

**Tests / CI locally:** `npm run typecheck` && `npm test` (PGlite in tests).

**Linux VPS:** `docs/deploy-vps.md`, `npm run pm2:start`

---

## Key docs

- `docs/shared-spec.md` — workflow + conventions  
- `docs/needs-attention-api.md` — Hive attention shape  
- `docs/handoffs/T-009.md` … `T-013.md` — recent waves  
- `PROGRESS.md` — append-only log  
- `TASKS.md` — task board  

---

## Ops reminders

- Single bot instance per token (duplicate `npm start` → button ack failures).
- Baseline: existing Hive items at first seed are **not** auto-posted; new items after seed are.
- `set-person` uses Discord modal + checkbox groups (`@discordjs/builders` for modal/checkboxes).
- Secrets: never commit `.env`.

---

## Suggested next work (optional)

- Add TASKS.md entry + handoff for `/farm-repost-alert` if you want it on the board.
- Tune classifier rules from production false positives (`src/features/classify/rules.ts`).
- Export or document current guild panel config (channel id, roster) outside Discord.