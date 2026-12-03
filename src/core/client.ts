import { Client, Events, GatewayIntentBits, Partials } from 'discord.js';
import type { AppContext } from '../app/context.js';
import type { Env } from '../config/env.js';
import { routeInteraction } from '../interactions/router.js';
import type { Logger } from './logger.js';

export function createDiscordClient(_env: Env, log: Logger, ctx: AppContext) {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    partials: [Partials.Channel],
  });

  client.once(Events.ClientReady, () => {
    log.info({ user: client.user?.tag, guilds: client.guilds.cache.size }, 'Discord client ready');
  });

  client.on(Events.InteractionCreate, (interaction) => {
    void routeInteraction(interaction, ctx);
  });

  return client;
}
