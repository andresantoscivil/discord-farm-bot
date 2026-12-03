# Progress log (append-only)

Format: see `docs/shared-spec.md`.

---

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
