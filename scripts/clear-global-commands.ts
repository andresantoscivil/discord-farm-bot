import { REST, Routes } from 'discord.js';
import { loadEnv } from '../src/config/env.js';

/** Removes all global slash commands for this app (fixes duplicate /status from old deploys). */
async function main() {
  const env = loadEnv();
  if (!env.DISCORD_TOKEN || !env.DISCORD_CLIENT_ID) {
    throw new Error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required');
  }

  const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN);
  await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body: [] });
  console.log('Cleared all global application commands for this bot.');
  console.log('Run npm run deploy:commands (prefer DISCORD_GUILD_ID set for guild-only commands).');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});