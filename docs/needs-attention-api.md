# Needs attention API

As of 2026-12-03

Your tool reads the automation panel's **Needs attention** tab with 2 GET calls and presses its buttons with a few
POST calls, all through PhoneHub with a PhoneHub login cookie. The answers below were read live on 2026-12-03 (GET
only); the login and its errors come from PhoneHub's code; no button was pressed. Run the example in section 9 once
with the tool's own account before building on it.

## 1. Login and rules

**Base URL:** `https://phones.hivemarketingspace.com/auto/api/ui`

1. `POST https://phones.hivemarketingspace.com/api/login`, header `Content-Type: application/json`, body
   `{"username": "...", "password": "..."}` → `200 {"ok": true, "user": {...}}` and a cookie **`hub_session`**.
2. Check `user.superAdmin` is `true` in that answer. Any PhoneHub account can log in, but only accounts allowed into
   the Automation tab get into `/auto`; the rest get `404 {"error": "not found"}`.
3. Send the cookie on every call. Log in **once** and keep it: it lasts 30 days from login (using it doesn't extend
   it). Log in again only after a `401`. Each login makes a new PhoneHub session, so never log in on every poll.
4. Log out: `POST https://phones.hivemarketingspace.com/api/logout`.

**Which account.** The Automation tab is open to PhoneHub admins and to accounts on the hub's Automation list. Give
the tool its own account: whatever it closes shows that name as "handled by". Best is a **non-admin** account that
the owner puts on the Automation list: an admin login also opens PhoneHub's admin pages (users, and Sheets with
account passwords). Every account that gets in has full control (reading and the buttons). There is no read-only
login or API key.

**Login errors.** Wrong name or password: `401 {"error": "Incorrect username or password."}`. Disabled account:
`403 {"error": "This account is disabled."}`. After 8 wrong tries from one IP, every login from that IP (even a right
one, any account, staff included) gets `429 {"error": "Too many attempts. Try again in N minute(s)."}` for 15
minutes. A session that ended (expired, logged out, password changed, account disabled or deleted): `/auto` calls
answer `401 {"error": "not signed in"}`.

**Rules**

- **Call it from a backend, not from a web page on another site.** No CORS headers are sent, and the cookie is
  `HttpOnly; Secure; SameSite=Lax`.
- Poll `/attention` no faster than **every 10 seconds** (what the panel does).
- Is the brain up? `GET https://phones.hivemarketingspace.com/auto/api/health` (no login) →
  `{"ok": true, "version": "...", "server_time": "..."}`. Does the cookie still work? `GET /me` →
  `{"user": {"username": "...", "display": "...", "can_control": true, ...}}`.
- Every POST sends `Content-Type: application/json` (else `415`). The body may be empty or `{}`; a body that isn't a
  JSON object gets `400`.
- **Times:** every `*_at` is UTC ISO 8601 with a `Z` (`"2026-12-03T20:11:54Z"`); a `day` is a **New York** date
  (`"2026-12-03"`); a `*_local` is New York `"HH:MM"`.
- **Links in answers** start with `/api/ui/...`: put `https://phones.hivemarketingspace.com/auto` in front and send
  the cookie (`/api/ui/screenshots/4709` → `https://phones.hivemarketingspace.com/auto/api/ui/screenshots/4709`).
- JSON answers are `Cache-Control: no-store`.

## 2. Endpoints

Paths come after the base URL.

| Method and path | What it does |
|---|---|
| `GET /attention` | What's open now (the tab's "Open now") |
| `GET /attention/history?day=YYYY-MM-DD` | Every item raised on one New York day, open or closed, and how it ended |
| `GET /screenshots/{id}` | A file an item links to (picture or report) |
| `POST /attention/{id}/resolve` | "Mark handled": closes one item |
| `POST /phones/{phone_id}/unpause` | "Resume": unpauses an app on a phone and closes that app's failed-run items there |
| `POST /jobs/{job_id}/mark-live` | "Yes, this was done" (for "Not sure if it posted") |
| `POST /jobs/{job_id}/mark-not-posted` | "This wasn't done": starts a new try (warm-up, then the post) |
| `POST /jobs/{job_id}/retry`, `/run-now`, `/skip`, `/stop` | The post's other buttons; only those in `item.job.actions` work |
| `GET /me` | Who the cookie belongs to |
| `GET /overview` | Optional: the tab's "Offline phones" list (section 3). Heavy |

**The buttons are real.** `run-now`, `retry` and `mark-not-posted` really post: the phone warms up for a few minutes,
then publishes. Build and test with the GET calls first.

**Files** (`GET /screenshots/{id}`): a PNG comes as `image/png`; XML, JSON and trace files all come as `text/plain`
(parse the JSON yourself). Files never change and may be cached for a day. They are kept 30 days: after that the
link stays on the item but answers `404 not_found`. Save a copy if you need it longer.

## 3. GET /attention: open now

```jsonc
{
  "count": 41,                 // the tab's red number = items + versions
  "items": [AttentionItem],    // red problems, newest first
  "versions": [VersionRow],    // apps older than the tested version, phone by phone
  "other": [AttentionItem]     // "Other problems": never counted, newest first, only the newest 200
}
```

- **What's in it:** open items raised since the Needs attention day began (midnight New York, or the previous
  midnight while a late night's posts still run), plus open items from earlier days that their post still needs:
  the post is still running, its retry is still to come, nobody answered "did it post?", its ERP "done" mark still
  hasn't gone through, or it is the failure that paused an app that is still paused. The brain closes the rest each
  new day.
- A red-kind item of a phone that is switched off sits in `other`, not `items`.
- Nothing raised before 2026-12-01 00:00 New York is shown or counted (a brain setting; it can move).
- **Leaving this list doesn't always mean closed:** an item moves to `other` when its phone is switched off, `other`
  keeps only the newest 200, and an older item can drop out while still open. There is no call for one item. To see
  how an item ended, read the history for the New York date of its `created_at` and find its `id`.

**VersionRow** (no `id`, no time: key it by `phone_id` + `app`; it can't be marked handled):

```json
{"phone_id": 7, "tag": "CHRIS 008", "house": "chris", "app": "facebook", "app_label": "Facebook",
 "version": "580.0.0.51.74", "dev_version": "587.0.0.39.55",
 "text": "CHRIS 008 · Facebook 580.0.0.51.74 · dev 587.0.0.39.55 · update from Play Store"}
```

It is the phone's state now, not an event. It goes when the app is updated, the app is switched off, or the phone is
switched off. Many can appear at once when the tested version is raised.

**Optional, the tab's "Offline phones" list** comes from `GET /overview`, not `/attention`. For each entry of
`houses` with `enabled` true: `online` false means "PC not reporting" (its phones' state is unknown); otherwise its
`phones` whose `state.code` is `"offline"` are offline (use `id`, `tag`, `house`). Offline duration for the
Offline phones tab may appear on `state` as an ISO timestamp (`since`, `offline_since`, `changed_at`, `at`) or as
seconds (`offline_seconds`, `for_seconds`). It's a heavy call (often over 2 seconds): poll it every 30–60 seconds at
most, and don't use it for the red number.

## 4. GET /attention/history: one day

`day` is a New York date; leave it out for today. A badly formed or impossible date: `400`.

```jsonc
{
  "day": "2026-12-02",
  "today": "2026-12-03",
  "days": [   // the last 31 days that had items (always today), newest first: for a day picker
    {"day": "2026-12-03", "total": 98, "open": 80, "handled": 1, "solved": 17, "not_handled": 0}
  ],
  "items": [  // every item RAISED that day (red and other), open or closed, newest first, at most 1000
    {
      /* ...every AttentionItem field (section 5)... */
      "outcome": "handled",                 // open | handled | solved | not_handled
      "closed_at": "2026-12-03T15:54:37Z",  // null while open
      "closed_by": "Andresantos"            // only when outcome is "handled", else null
    }
  ]
}
```

| `outcome` | Meaning |
|---|---|
| `open` | Not closed yet |
| `handled` | A person closed it, in the panel or through this API: Mark handled, Resume, "Yes, this was done" / "This wasn't done" |
| `solved` | The brain closed it: the retry posted, the internet came back, the API found the post, the ERP task got done (also by hand) |
| `not_handled` | Nobody did anything; the next day's roll closed it |

- An item belongs to the day it was **raised**, however late it was closed. Items are never deleted.
- `closed_by` is the PhoneHub username with its first letter capitalised (not the display name): compare without case.
- `days[].total` counts every item, so it can be more than the 1000 `items` returned.
- Every field except `outcome`, `closed_at` and `closed_by` shows things **as they are now** (the post's current
  state, the phone's current tag). Offer buttons only on items whose `outcome` is `open`.
- Not the same list as `/attention`: Open now also holds older items still waiting, and an older `open` item here
  may already be gone from Open now (the next day's roll closes it as `not_handled`).
- Days before 2026-12-01 come back empty.

## 5. AttentionItem

One real item (account details changed):

```json
{
  "id": 693,
  "kind": "run_failed",
  "kind_label": "Failed run",
  "needs_attention": true,
  "reason": "Instagram · phone disconnected at Scrolling down slowly to Account type and tools",
  "message": "Failed: the phone disconnected from the PC (USB) during \"Scrolling down slowly ...\" (it's connected again now). Nothing was posted. It's back on the PC, so it tries again by itself.",
  "created_at": "2026-12-03T20:11:54Z",
  "phone_id": 18, "tag": "CHRIS 003", "house": "chris",
  "app": "instagram", "app_label": "Instagram",
  "job_id": "j20261203-d1d9eb", "erp_task_id": "n174kz2z...", "task_title": "Trial Reel 1",
  "task_label": "Trial Reel 1", "model_name": "Claire",
  "phase": "post", "attempt": 2, "step": "Scrolling down slowly to Account type and tools", "step_number": 5,
  "doing": null, "where": "trial_reels.py TrialReelPoster.prepare, line 165",
  "error": "Lost the connection to the phone: Remote end closed connection without response",
  "last_action": "Swiping up",
  "cause": "phone_offline",
  "cause_text": "The phone disconnected from the PC (USB) during \"Scrolling down slowly ...\" (it's connected again now)",
  "failed_twice": false, "story_share": false, "health_note": null,
  "files": {"screenshot": "/api/ui/screenshots/4709", "elements": "/api/ui/screenshots/4710",
            "report": "/api/ui/screenshots/4712", "trace": null, "before": "/api/ui/screenshots/4711"},
  "screenshot_url": "/api/ui/screenshots/4709",
  "can_resume": true,
  "job": { "...": "JobBrief, see below" },
  "version_note": null
}
```

Every item has every field; what doesn't apply is `null` (or `false`).

| Field | Meaning |
|---|---|
| `id` | The item's number. Never changes; a higher number is newer |
| `kind`, `kind_label` | What kind of problem (section 6). Show `kind_label` as sent; new kinds can appear |
| `needs_attention` | `true` for the red kinds. A red-kind item of a switched-off phone still says `true` but sits in `other`: the list an item is in decides red, not this flag |
| `reason` | One short line for a card; set for red kinds, `null` for the others |
| `message` | The full sentence to show. Its "tries again at …" part is worked out fresh on every call |
| `created_at` | When it was raised (UTC) |
| `phone_id`, `tag`, `house` | Which phone (`tag` like `"MATT 032"`; `house` is `matt`, `chris` or `boxes`), or `null` |
| `app`, `app_label` | `instagram`, `facebook`, `threads`, `tiktok` and their names, or `null` |
| `job_id`, `erp_task_id`, `task_title`, `task_label`, `model_name` | Which post and ERP task it is about, when there is one |
| `phase` | `"warmup"` or `"post"` |
| `attempt`, `step`, `step_number`, `doing`, `where`, `error`, `last_action` | Where a run stopped (failed runs; "not sure" items have some). `attempt` is the try that failed |
| `cause`, `cause_text` | Why it really failed, when known: `phone_offline`, `no_internet`, `logged_out`, `screen_locked`, `app_crashed`, `account_blocked`, `panel_open`, `media_limited` |
| `failed_twice` | `true`: that app is now paused on the phone and needs Resume |
| `story_share` | `true`: TikTok posted, but the share to story failed (share it by hand) |
| `health_note` | A sentence about the phone's health when the run ended (it's already at the end of `message`), or `null` |
| `files` | Links, any can be `null`: `screenshot` (PNG, the screen when it failed), `elements` (XML, every element on that screen), `before` (XML, the screen the last tap was made on), `report` (JSON), `trace` (text, the error trace after a crash) |
| `screenshot_url` | Same as `files.screenshot` |
| `can_resume` | `true` on any failed run with a phone and an app. Show Resume only when `failed_twice` is also `true` (section 7) |
| `job` | The post's summary (JobBrief) or `null` |
| `version_note` | Set when the failed app is older than the tested version: "update the app first" |

**Items change.** Keep the `id`, but re-read every field on every poll.

- A failed run that fails again keeps its `id` and `created_at` and gets a new `message`, `step`, `error`, `files`,
  and `failed_twice: true`.
- The brain can close a failed run and raise a new `unknown_post` item (new `id`) for the same `job_id`.
- A problem still there after its item closed (by a person or by the next day's roll) comes back as a **new** item
  with a new `id`. The same phone can get a new `no_internet`, `proxy_down` or `storage_full` item every day.
- To group items about the same thing, use `kind` + `phone_id` + `app` + `job_id` / `erp_task_id`.

**JobBrief** (inside `job`): `id`, `state` and `state_label` (`unknown` = "Not sure it posted. Check the account",
`failed_safe`, `planned`, `posted`, `cancelled`, ...), `actions` (the buttons it has now: `run_now`, `skip`, `retry`,
`stop`, `mark_live`, `mark_not_posted`), `kind`, `kind_label` (Reel, Story, ...), `label`, `erp_name`,
`erp_task_id`, `task_title`, `app`, `app_label`, `account` (the username on the app), `caption`, `story`,
`add_music`, `day`, `planned_at`, `planned_at_local`, `started_at`, `share_tapped_at`, `finished_at`, `retry_at`,
`attempt` (the current try), `fail_count`, `posted`, `last_step`, `reason`, `phone_id`, `tag`, `house`, `phase`,
`run_mode`, `is_test`, `test_seconds`, `practice_only`, `audio_replaced`, `erp_done_at`, `erp_done_at_local`,
`erp_done_error`, `api` (TikHub's check, or `null`), `outlook` (today's posts only, or `null`).

- `posted` is **text**, not a boolean: `"true"`, `"false"`, `"unknown"` or `null`. (`"false"` is truthy in code.)
- `job.house` is the PC holding the post right now (`null` when none): use the item's `house` for the phone's PC.

## 6. Kinds and what closes them

Red (in `items`, counted):

| `kind` | `kind_label` | What closes it |
|---|---|---|
| `run_failed` | Failed run | The retry or a later run of that app on that phone posts; Resume; the try ending "not sure" (an `unknown_post` replaces it); Mark handled (a paused app stays paused). Otherwise the next day's roll, unless its retry is still to come or the app it paused is still paused. A `story_share: true` item closes only when the ERP share task is done, by Mark handled, or at the roll |
| `unknown_post` | Not sure if it posted | "Yes, this was done" / "This wasn't done", or TikHub's API finding the post (`solved`). The day roll never closes it while nobody has answered. Mark handled closes it but leaves the post undecided: answer it instead |
| `late_post` | An earlier run may have posted | Mark handled; "Yes" / "This wasn't done" or the API on that post; or the next day's roll once that post's run is over |
| `account_gone` | Account blocked or gone | Mark handled, or the next day's roll. Usually that app was switched off on the phone; after 3 accounts of one app in a day it's left on (the message says so) |
| `api_not_found` | Not found by the API | Mark handled, or the next day's roll |
| `api_cap` | API limit | The next day's roll, raising the API cap so today's spend fits, or Mark handled (it doesn't come back that day) |
| `no_internet` | No internet | Internet back on two readings in a row, or the phone switched off. Mark handled holds until this outage ends. Still down after the day's roll: a new item (new `id`) |
| `proxy_down` | Proxy not working | The proxy works again or is switched off, or the phone is off, unplugged or its PC offline. Marked handled (or rolled over) while still broken: a new item within seconds |
| `storage_full` | Storage full | 500 MB or more free again, or the phone is off, unplugged or its PC offline. Marked handled (or rolled over) while still full: a new item within seconds |

Other problems (in `other`, never counted):

| `kind` | `kind_label` | What closes it (besides Mark handled or the next day's roll) |
|---|---|---|
| `held_task` | Task needs you | The task is fixed or removed in the ERP |
| `unroutable_task` | Task has no phone | The task is fixed or removed in the ERP |
| `media_failed` | Couldn't get the media | The media arrives, or its task's day passes |
| `erp_write` | Couldn't mark it done in the ERP | The ERP takes "done" (stays open across days until then) |
| `sync_failed` | Couldn't reach the ERP | The next good ERP read |
| `typing_pasted` | Typing keyboard not working | A later run on that phone types every box |
| `code_update` | A PC couldn't install the update | The PC installs the update |
| `audio_replaced` | Original audio not allowed | |
| `staff_timeout` | Staff were using the phone | |
| `house_report` | Late report from a PC | |
| `house_setup` | A PC was set up | |
| `other` | Other | The ERP is fixed |
| `no_song` | Posted without a song | New on 2026-12-03: none of our songs was found, so the post went without one; check the post. Nothing else closes it, and once marked handled it doesn't come back |

`second_failure` ("Failed twice, paused") and `version_warning` ("App version not tested") exist only in rows from
before 2026-11-25, so they never show now.

## 7. The buttons

All are `POST` with `Content-Type: application/json`.

**Mark handled:** `POST /attention/{id}/resolve`, body `{}` → `{"ok": true}`.

- Closes that one item and **changes nothing else**. It answers `{"ok": true}` even if the item was already closed
  or doesn't exist.
- On `unknown_post` the post stays undecided (not marked posted, not ticked in the ERP, not sent again): use
  "Yes, this was done" / "This wasn't done" instead. On a paused app, the app stays paused: use Resume.
- `proxy_down` and `storage_full` come back as a new item while the problem lasts; `no_internet` stays closed until
  that outage ends; `held_task`, `unroutable_task`, `other`, `audio_replaced` and `typing_pasted` are closed for
  good (the same problem isn't raised again).
- Rows in `versions` have no id and can't be marked handled.

**Resume:** `POST /phones/{phone_id}/unpause`, body `{"app": "<item.app>"}` (left out = `instagram`) →
`{"phone": PhoneCard}`.

- Show it only when `item.can_resume` **and** `item.failed_twice` are both `true` (the panel's rule): `can_resume`
  alone is true even on a first failure that retries by itself.
- It unpauses that app on the phone (it doesn't switch on an app that is Off), closes **every** open failed-run item
  of that app on that phone (not the share-to-story ones), and re-times the phone's posts (overdue ones go to the end
  of its day).
- It never answers `409`: `200` even when nothing was paused. `404 not_found`: no such phone, or nothing set up for
  that app on it. `400 bad_request`: unknown app.

**"Not sure if it posted"** (`kind` `unknown_post`): someone checks the account first, then:

- `POST /jobs/{job_id}/mark-live`, body `{}`: **it did post.** Marks it posted (its ERP task then gets ticked done)
  and closes every open item of that post. For a TikTok reel that should also have gone to the story, a new red
  "Failed run" item (`story_share: true`) may appear right after: share it by hand.
- `POST /jobs/{job_id}/mark-not-posted`, body `{}`: **it didn't.** Starts a new try now: a fresh warm-up (2–5
  minutes by default), then the post. It only runs while the phone is on, the app is on and not paused, and posting
  isn't paused for everyone; otherwise it waits. Closes every open item of that post.
- Both answer `{"job": JobBrief}`, and work only while `job.state` is `unknown`.

**The post's other buttons** (`retry`, `run-now`, `skip`, `stop`): only those in `item.job.actions`. `actions` uses
underscores, the URL hyphens: `run_now` → `/run-now`, `mark_live` → `/mark-live`, `mark_not_posted` →
`/mark-not-posted`. Like the panel, don't offer them on a `failed_twice` item (unless it's `unknown_post`): a retry
waits while the app is paused, so press Resume there. Retry doesn't close the item; it closes by itself when the
retry posts. Each answers `{"job": JobBrief}`.

## 8. Errors

Go by the HTTP status first. The brain's own errors are `{"error": "<code>", "message": "<plain English>"}`: show
`message`. PhoneHub's are `{"error": "<sentence>"}`. A wrong method or a bad id comes back as `{"detail": ...}`.

| Status | Body | When |
|---|---|---|
| 400 | `bad_request` | Bad `day`, a body that isn't a JSON object, or an unknown `app` |
| 401 | `{"error": "not signed in"}` (PhoneHub) | No cookie, or the session ended: log in again |
| 403 | `{"error": "This account is disabled."}` (PhoneHub, at login) | The tool's account was disabled |
| 404 | `{"error": "not found"}` (PhoneHub) | The account isn't allowed into the Automation tab |
| 404 | `not_found` | No such phone, job, file or button; nothing set up for that app on the phone; a file older than 30 days |
| 405, 422 | `{"detail": ...}` | Wrong method, or an id in the path that isn't a number |
| 409 | `not_possible` (no longer in `job.actions`), `phone_disabled`, `already_posted`, `too_late` (Stop after Share), `not_runnable`; rarely `state_conflict` or `not_now` | Only the post's buttons; show `message`. Mark handled and Resume never give 409 |
| 415 | `bad_request` | The POST's `Content-Type` isn't `application/json` |
| 429 | `{"error": "Too many attempts. ..."}` (PhoneHub) | Login locked for that IP (section 1) |
| 500 | `{"error": "server error"}` or plain text | Try again later |
| 502 | `{"error": "The automation panel is not running."}` | The brain is down **or didn't answer within 120 seconds**. Read the item again before pressing a button again: the first press may have worked |
| 503 | `{"error": "Automation is not set up."}` | PhoneHub's link to the brain isn't set up |
| other 5xx, HTML | Cloudflare's page | PhoneHub can't be reached |

## 9. Example (Python and curl)

```python
import requests

BASE = "https://phones.hivemarketingspace.com"
s = requests.Session()

r = s.post(f"{BASE}/api/login", json={"username": "TOOL_USER", "password": "TOOL_PASSWORD"}, timeout=30)
r.raise_for_status()                       # the session now holds the hub_session cookie
if not r.json()["user"].get("superAdmin"):
    raise SystemExit("This account isn't allowed into the Automation tab")

def get(path, **params):
    r = s.get(f"{BASE}/auto/api/ui{path}", params=params, timeout=130)
    r.raise_for_status()                   # 401: log in again; 404: not allowed; 502: brain down or slow
    return r.json()

open_now = get("/attention")
print(open_now["count"], "red")
for item in open_now["items"]:
    print(item["id"], item["tag"], item["kind_label"], "-", item["message"])

history = get("/attention/history", day="2026-12-02")
for item in history["items"]:
    print(item["id"], item["kind_label"], item["outcome"], item["closed_by"])

# Mark one handled (a real button):
# s.post(f"{BASE}/auto/api/ui/attention/693/resolve", json={}, timeout=130).raise_for_status()
```

Same with curl:

```bash
curl -c jar.txt -H 'Content-Type: application/json' \
     -d '{"username":"TOOL_USER","password":"TOOL_PASSWORD"}' https://phones.hivemarketingspace.com/api/login
curl -b jar.txt https://phones.hivemarketingspace.com/auto/api/ui/attention
```
