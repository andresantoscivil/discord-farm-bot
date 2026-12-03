import { REST, Routes, SlashCommandBuilder } from 'discord.js';
import { loadEnv } from '../src/config/env.js';

const commands = [
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Configure alert channel and mention routing rules'),
  new SlashCommandBuilder().setName('status').setDescription('Show bot and Hive poller status'),
].map((c) => c.toJSON());

async function main() {
  const env = loadEnv();
  if (!env.DISCORD_TOKEN || !env.DISCORD_CLIENT_ID) {
    throw new Error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required');
  }

  const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN);

  if (env.DISCORD_GUILD_ID) {
    await rest.put(Routes.applicationGuildCommands(env.DISCORD_CLIENT_ID, env.DISCORD_GUILD_ID), {
      body: commands,
    });
    console.log(`Deployed ${commands.length} guild commands.`);
  } else {
    await rest.put(Routes.applicationCommands(env.DISCORD_CLIENT_ID), { body: commands });
    console.log(`Deployed ${commands.length} global commands.`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
