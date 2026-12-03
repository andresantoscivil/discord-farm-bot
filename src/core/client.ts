import { Client, Events, GatewayIntentBits, Partials } from 'discord.js';
import type { Env } from '../config/env.js';
import type { Logger } from './logger.js';

export function createDiscordClient(_env: Env, log: Logger) {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    partials: [Partials.Channel],
  });

  client.once(Events.ClientReady, () => {
    log.info({ user: client.user?.tag }, 'Discord client ready');
  });

  return client;
}
