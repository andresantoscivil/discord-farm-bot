import { REST, Routes } from 'discord.js';
import { buildSlashCommandBodies } from '../src/commands/slash-definitions.js';
import { SLASH_COMMANDS } from '../src/commands/names.js';
import { loadEnv } from '../src/config/env.js';

const commands = buildSlashCommandBodies();

async function main() {
  const env = loadEnv();
  if (!env.DISCORD_TOKEN || !env.DISCORD_CLIENT_ID) {
    throw new Error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required');
  }

  const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN);

  const guildId = env.DISCORD_GUILD_ID?.trim();
  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, guildId), {
      body: commands,
    });
    console.log(`Deployed ${commands.length} guild commands for guild ${guildId}.`);
    console.log(`Use /${SLASH_COMMANDS.status} and /${SLASH_COMMANDS.panel} in that server.`);
  } else {
    await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body: commands });
    console.log(`Deployed ${commands.length} global commands.`);
    console.log('Tip: set DISCORD_GUILD_ID in .env to register only on your server (faster, less clutter).');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});