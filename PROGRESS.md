# Progress log (append-only)

Format: see `docs/shared-spec.md`.

---

## 2026-12-05 21:25 UTC — orchestrator — GitHub handoff checkpoint

- **Done:** `PROJECT_STATUS.md` for cross-machine resume; staged full wave 3–7 tree (classifier, baseline, group mentions, `set-person` modal, `/farm-repost-alert`, analytics, migrations 002–007, handoffs, scripts)
- **Next:** On other PC: clone, `.env`, `npm run deploy:commands`, single `npm start`
- **Notes:** Remote `origin` → `andresantoscivil/discord-farm-bot`. Roster/DB state is in Postgres, not git.

## 2026-12-04 17:30 UTC — implementer — T-011 T-012 T-013

- **Done:** Classifier G1–G5; migration 004 + people/incidents/reminder CAS; group mentions, post policy for other G4/G5, poller reminders + incident sync, panel `set-person`, category line on cards
- **Next:** `npm run deploy:commands`; map 8 person slots; single `npm start`
- **Notes:** Handoffs `docs/handoffs/T-011.md` … `T-013.md`

## 2026-12-04 16:45 UTC — implementer — T-010

- **Done:** Connect baseline seed; skip auto-post for snapshotted fps; `/farm-oldproblems`; tests
- **Next:** `npm run deploy:commands`; restart bot; confirm no 28-card flood
- **Notes:** Handoff `docs/handoffs/T-010.md`

## 2026-12-04 16:10 UTC — implementer — T-009

- **Done:** PhoneHub login + `GET /auto/api/ui/attention`; map red/other; env `HIVE_USERNAME`/`HIVE_PASSWORD`; mock/smoke/tests/docs
- **Next:** Point prod `.env` at live site credentials; reconfigure `/farm-panel` rules for `house` + `kind`
- **Notes:** Handoff `docs/handoffs/T-009.md`. T-008 cancelled (no Bearer bot API).

## 2026-12-04 15:35 UTC — orchestrator — Buttons + T-007 + T-008 prep

- **Done:** Alert buttons defer before DB; T-007 PM2/deploy doc/CAS tests/smoke:hive-api; `docs/hive-server-implementation.md` for Hive team
- **Next:** Implement T-008 routes in Hive Phones; VPS `.env` + `pm2 start`
- **Notes:** Test mock buttons after single `npm start` restart

## 2026-12-04 15:10 UTC — orchestrator — Wave 3 T-004 T-005 T-006

- **Done:** Hive client + poller + diff (T-004); CV2 alerts, CAS buttons, snooze wake (T-005); `/farm-panel` subcommands + deploy (T-006); typecheck + 12 tests; guild command deploy
- **Next:** T-007 PM2 / hardening; T-008 Hive API in phones repo
- **Notes:** Handoffs `docs/handoffs/T-004.md` … `T-006.md`. Local dev: `npm run mock:hive` + `HIVE_BASE_URL=http://127.0.0.1:3099` `HIVE_BOT_TOKEN=test-token`

## 2026-12-03 18:46 UTC — orchestrator — GitHub + Postgres

- **Done:** Repo https://github.com/nathaliacardosovca/discord-farm-bot (private); Postgres via `DATABASE_URL`; PGlite tests; docs updated
- **Next:** Create Neon/Supabase DB, paste connection string into `.env`, run `npm start`
- **Notes:** Migrations run on boot in `openDatabase()`

---

## 2026-12-03 18:02 UTC — orchestrator — Wave 2

- **Done:** T-003 DB (migration + repositories + tests); T-002 interaction router, `/status`, `/panel` stub, `hive:*` button resolve CAS; typecheck + 6 tests pass
- **Next:** Wave 3 — T-004 Hive poller, then T-005 alerts
- **Notes:** Deploy slash commands before testing in Discord: `npm run deploy:commands`

---

## 2026-12-03 17:50 UTC — orchestrator — Wave 0–3

- **Done:** `docs/shared-spec.md`; workflow docs; five subagents + four skills; T-001 scaffold; `npm run typecheck` / `test` / `lint` pass; initial git commit
- **Next:** T-002 Core Discord client + T-003 Database (wave 2)
- **Notes:** Frontmatter `model` fields verified against `docs/shared-spec.md` (all match). On first real `/planner-opus` run, confirm the task card shows the expected runtime model.

## 2026-12-03 17:48 UTC — reviewer — Wave 1 consistency

- **Done:** Cross-check: skill folder names match frontmatter; agent names match `docs/shared-spec.md`; bot strings English (`/panel`, `Resolved`, etc. in skills); `better-sqlite3` deferred per ADR-006
- **Next:** Orchestrator wrap-up
- **Notes:** **Approved** (no file edits by reviewer)
