# Progress log (append-only)

Format: see `docs/shared-spec.md`.

---

## 2026-12-03 17:50 UTC — orchestrator — Wave 0–3

- **Done:** `docs/shared-spec.md`; workflow docs; five subagents + four skills; T-001 scaffold; `npm run typecheck` / `test` / `lint` pass; initial git commit
- **Next:** T-002 Core Discord client + T-003 Database (wave 2)
- **Notes:** Subagent `model` slugs use Cursor catalog (`composer-2.5-fast`, `grok-4.7-xhigh-fast`). Confirm on first `/planner-opus` invocation per plan verify-models step.

## 2026-12-03 17:48 UTC — reviewer — Wave 1 consistency

- **Done:** Cross-check: skill folder names match frontmatter; agent names match `docs/shared-spec.md`; bot strings English (`/panel`, `Resolved`, etc. in skills); `better-sqlite3` deferred per ADR-006
- **Next:** Orchestrator wrap-up
- **Notes:** **Approved** (no file edits by reviewer)
