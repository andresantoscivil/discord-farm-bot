# Deploy Farm Checker bot (VPS + PM2)

## Requirements

- **Node.js 24+**
- **Postgres** (`DATABASE_URL` — Supabase/Neon pooler URL recommended)
- **One** long-running process per `DISCORD_TOKEN` (no duplicate `npm start` / PM2 instances)
- Discord bot in your company server; `DISCORD_GUILD_ID` set for guild slash commands

## Production environment (`.env` on server)

Copy from [.env.example](../.env.example). Never commit `.env`.

| Variable | Required | Notes |
| -------- | -------- | ----- |
| `DISCORD_TOKEN` | yes | Bot token |
| `DISCORD_CLIENT_ID` | yes | Application id |
| `DISCORD_GUILD_ID` | strongly recommended | Guild-only commands |
| `DATABASE_URL` | yes | Postgres SSL URL |
| `HIVE_BASE_URL` | yes | `https://phones.hivemarketingspace.com` or mock URL in dev |
| `HIVE_USERNAME` / `HIVE_PASSWORD` | yes in prod | PhoneHub Automation-tab account (see [needs-attention-api.md](./needs-attention-api.md)) |
| `POLL_INTERVAL_MS` | no | Default `60000` |
| `SNOOZE_MINUTES` | no | Default `60` |
| `LOG_LEVEL` | no | Default `info` |
| `TIKHUB_API_KEY` | no | TikHub API key for `/farm-accounts` Instagram checks |
| `ACCOUNT_CHECK_TIME` | no | Daily check time `HH:MM` (default `09:00`) |
| `ACCOUNT_CHECK_TZ` | no | IANA timezone (default `America/Sao_Paulo`) |

After deploy, configure Discord in-server:

1. `/farm-panel channel` — alert channel
2. `/farm-panel fallback-role` / `add-rule` — mentions
3. `/farm-status` — poller health
4. Optional: `/farm-accounts add` — Instagram usernames; set `TIKHUB_API_KEY` in `.env`; run `npm run deploy:commands` after upgrading

### TikHub API key (`TIKHUB_API_KEY`)

Create a Bearer token in your [TikHub](https://tikhub.io) account (API / dashboard). The bot sends it as `Authorization: Bearer …` to `fetch_user_posts` — never put it in Discord or GitHub.

**Windows VPS (scheduled task):** edit the `.env` next to the bot (same folder you use for `DiscordFarmBot`), add:

```env
TIKHUB_API_KEY=paste_your_token_here
# optional:
# ACCOUNT_CHECK_TIME=09:00
# ACCOUNT_CHECK_TZ=America/Sao_Paulo
```

Then restart the scheduled task `DiscordFarmBot`. Verify with:

```powershell
& C:\nodejs-24\npm.cmd run check:env
```

You should see `TIKHUB_API_KEY: set`. In Discord, `/farm-accounts check-now` should post a summary instead of saying the key is missing.

Cursor **App Secrets** can store `TIKHUB_API_KEY` for team members in the dashboard ([Apps → App Secrets](https://cursor.com/t/24891405/dashboard/apps/security/secrets)); the live bot on your VPS still needs the same variable in that server’s `.env`.

## First-time server setup

```bash
git clone <your-repo-url> discord-farm-bot
cd discord-farm-bot
npm ci
cp .env.example .env
# edit .env with production secrets
npm run deploy:commands
```

Migrations run automatically on `npm start` / PM2 boot.

## PM2

Install globally if needed: `npm install -g pm2`

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup   # follow printed instructions for boot on reboot
pm2 logs discord-farm-bot
pm2 restart discord-farm-bot
```

The ecosystem file loads `.env` via `tsx --env-file=.env` (Node 24+).

## Smoke checks

```bash
npm run check:env
npm run typecheck
npm test
npm run smoke:hive-api   # against HIVE_BASE_URL + HIVE_USERNAME / HIVE_PASSWORD
```

In Discord: `/farm-status` should show Postgres OK and Hive poller OK when token and API work.

## Local dev with mock Hive

Terminal 1: `npm run mock:hive`  
Terminal 2: set `HIVE_BASE_URL=http://127.0.0.1:3099`, `HIVE_USERNAME=test-user`, `HIVE_PASSWORD=test-pass`, then `npm start`.

## Troubleshooting

| Symptom | Likely cause |
| ------- | ------------- |
| Slash "interaction failed" | Two bot processes, or ack after 3s (router defers slash; buttons defer before DB) |
| No alerts | No `/farm-panel channel`, or missing/invalid Hive credentials |
| Hive poller error | Login failed, account not on Automation tab, or brain down (502) |