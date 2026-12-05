# Hive integration contract (Discord bot)

The bot reads the live PhoneHub **Needs attention** tab via session cookie auth. Full upstream spec: [needs-attention-api.md](./needs-attention-api.md).

## Authentication

1. `POST {HIVE_BASE_URL}/api/login` with JSON `{"username","password"}` → `hub_session` cookie (30 days).
2. Send `Cookie: hub_session=...` on `GET {HIVE_BASE_URL}/auto/api/ui/*`.
3. Log in once per process; re-login only after `401 not signed in`. Do not log in every poll.

**Env:** `HIVE_USERNAME`, `HIVE_PASSWORD`, `HIVE_BASE_URL` (default `https://phones.hivemarketingspace.com`).

There is no Bearer token or read-only API key.

## Poll

| Call | Purpose |
|------|---------|
| `GET /auto/api/ui/attention` | Open red items + `other` list |
| `GET /auto/api/ui/me` | Smoke / session check |

Minimum poll interval: **10 seconds** (`POLL_INTERVAL_MS` ≥ 10000).

## Bot normalization

PhoneHub `AttentionItem` rows are mapped to the bot’s internal shape:

| Bot field | Source |
|-----------|--------|
| `fingerprint` | `attn:{id}` |
| `errorType` | `kind` (routing rules) |
| `errorLabel` | `kind_label` (Discord title) |
| `farmId` / `farmName` | `house` |
| `phoneName` | `tag` |
| `message` | `message` |
| `detailUrl` | `{HIVE_BASE_URL}/auto` |

- **New Discord alerts:** only `items` (red list).
- **Still open (no auto-resolve):** `items` + `other`.
- **Ignored:** `versions` rows (no stable id).

## Discord-only actions (this milestone)

`Resolved` and `Snooze` update Postgres/Discord only. No Hive `POST /attention/{id}/resolve` yet.

## Errors

Show PhoneHub `error` or brain `message`. After repeated failures the bot posts a single “Hive is unreachable” notice (502 brain down, network, etc.).

## Changelog

- 2026-12-04: Switched from draft `GET /api/bot/attention` Bearer API to live PhoneHub UI API.
- 2026-12-03: Initial draft Bearer contract (superseded).