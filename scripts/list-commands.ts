import { REST, Routes } from 'discord.js';
import { loadEnv } from '../src/config/env.js';

async function main() {
  const env = loadEnv();
  const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN!);
  const appId = env.DISCORD_CLIENT_ID!;

  const global = (await rest.get(Routes.applicationCommands(appId))) as { name: string }[];
  console.log('Global commands:', global.map((c) => c.name).join(', ') || '(none)');

  const guilds = (await rest.get(Routes.userGuilds())) as { id: string; name: string }[];
  for (const g of guilds) {
    const guildCmds = (await rest.get(Routes.applicationGuildCommands(appId, g.id))) as {
      name: string;
    }[];
    if (guildCmds.length) {
      console.log(`Guild "${g.name}" (${g.id}):`, guildCmds.map((c) => c.name).join(', '));
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});