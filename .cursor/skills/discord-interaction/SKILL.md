---

name: discord-interaction
description: Build persistent Discord buttons and routers with deferUpdate, customId namespace, CAS, and English copy. Use for alerts and panel UI.
paths: src/interactions/**,src/features/**/**/*.ts
---

# Discord interactions

## customId

- Pattern: `hive:action:payload` (max 100 chars)
- Register handlers in `src/interactions/router.ts`
- No `MessageComponentCollector` for alert buttons

## Acknowledgment

```ts
await interaction.deferUpdate(); // edit same message
// or
await interaction.deferReply({ flags: MessageFlags.Ephemeral });
```

Before DB or HTTP > ~1s.

## CAS pattern

```sql
UPDATE alerts SET status = 'resolved', resolved_by = ? WHERE id = ? AND status = 'open';
```

If `changes === 0`, reply ephemeral: `Already resolved by <user>.`

## Copy

All labels English: `Resolved`, `Snooze`, `Open in Hive`.

## Components V2

Use `MessageFlags.IsComponentsV2` and builders; no `content`/`embeds` on same message.
