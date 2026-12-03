# Hive bot API contract (draft)

Implement on Hive Phones server. Bot uses Bearer auth.

## Authentication

```http
Authorization: Bearer <HIVE_BOT_TOKEN>
```

## GET /api/bot/catalog

Stable ids for farms, people, systems (for routing UI and links).

```json
{
  "serverTime": "2026-12-03T12:00:00.000Z",
  "farms": [{ "id": "farm-1", "name": "Box A" }],
  "users": [{ "id": 12, "username": "va1", "role": "va" }]
}
```

## GET /api/bot/attention

Current items requiring attention (errors/warnings). Shape is draft until attention tab is finalized.

```json
{
  "serverTime": "2026-12-03T12:00:00.000Z",
  "items": [
    {
      "fingerprint": "sha256-or-stable-id",
      "severity": "error",
      "errorType": "offline",
      "farmId": "farm-1",
      "farmName": "Box A",
      "serial": "ABC123",
      "phoneName": "Phone 7",
      "message": "Device unreachable",
      "detailUrl": "https://phones.hivemarketingspace.com/auto/attention#item=...",
      "assignedUserId": 12,
      "firstSeenAt": "2026-12-03T11:00:00.000Z",
      "lastSeenAt": "2026-12-03T12:00:00.000Z"
    }
  ]
}
```

### Field notes

- `fingerprint` — unique stable key for diff (required).
- `severity` — `error` | `warning` | `info`.
- `errorType` — machine key for routing rules (e.g. `offline`, `proxy_down`).
- `detailUrl` — used for **Open in Hive** link button.

## Errors

```json
{ "error": "Human readable message" }
```

HTTP 401 if token invalid. Bot should backoff and surface single "Hive is unreachable" after repeated failures.

## Changelog

- 2026-12-03: Initial draft for bot scaffold.
