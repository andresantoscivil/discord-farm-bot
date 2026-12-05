import { Client, Events, GatewayIntentBits, REST, Routes } from 'discord.js';
import { buildSlashCommandBodies } from '../src/commands/slash-definitions.js';
import { SLASH_COMMANDS } from '../src/commands/names.js';
import { loadEnv } from '../src/config/env.js';

const body = buildSlashCommandBodies();

/** Wipe old /panel + /status everywhere, register /farm-panel + /farm-status on your server only. */
async function main() {
  const env = loadEnv();
  const token = env.DISCORD_TOKEN!;
  const appId = env.DISCORD_CLIENT_ID!;
  const rest = new REST({ version: '10' }).setToken(token);

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });
  const ready = new Promise<void>((resolve) => {
    client.once(Events.ClientReady, () => resolve());
  });
  await client.login(token);
  await ready;
  const guilds = [...client.guilds.cache.values()].map((g) => ({ id: g.id, name: g.name }));
  await client.destroy();

  await rest.put(Routes.applicationCommands(appId), { body: [] });
  console.log('Cleared global commands.');

  for (const { id: guildId, name } of guilds) {
    await rest.put(Routes.applicationGuildCommands(appId, guildId), { body: [] });
    console.log(`Cleared guild commands: ${name}`);
  }

  const configuredGuild = env.DISCORD_GUILD_ID?.trim();
  const targetGuildId = configuredGuild || guilds[0]?.id;
  if (!targetGuildId) {
    throw new Error('Bot is not in any guild.');
  }

  await rest.put(Routes.applicationGuildCommands(appId, targetGuildId), { body });
  console.log(
    `Deployed on guild ${targetGuildId}: /${SLASH_COMMANDS.status}, /${SLASH_COMMANDS.panel}`,
  );
  if (!configuredGuild) {
    console.log(`Tip: add DISCORD_GUILD_ID=${targetGuildId} to .env`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});