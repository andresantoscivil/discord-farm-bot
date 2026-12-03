---

name: slash-command
description: Add slash commands with English names/descriptions and deploy script. Use for /panel and /status.
paths: src/commands/**,scripts/deploy-commands.ts
---

# Slash commands

## Naming

- Command names English: `panel`, `status`
- Descriptions English (Discord limits apply)

## Structure

- One file per command under `src/commands/`
- Register in deploy script and interaction router (`isChatInputCommand`)

## Permissions

- `/panel`: `ManageGuild` or configured admin role (re-check in handler)
- Defer before DB: `await interaction.deferReply({ ephemeral: true })` for config UIs

## Deploy

```bash
npm run deploy:commands
```

Uses `DISCORD_TOKEN` and `DISCORD_CLIENT_ID` from env.
