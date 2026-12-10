import { Client, Events, GatewayIntentBits, Partials } from 'discord.js';
import type { AppContext } from '../app/context.js';
import type { Env } from '../config/env.js';
import { startInstagramDailyScheduler } from '../features/accounts/scheduler.js';
import { startHivePoller } from '../features/monitor/poller.js';
import { routeInteraction } from '../interactions/router.js';
import { onShutdown } from './shutdown.js';
import type { Logger } from './logger.js';

export function createDiscordClient(_env: Env, log: Logger, ctx: AppContext) {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    partials: [Partials.Channel],
  });

  client.once(Events.ClientReady, () => {
    log.info(
      { user: client.user?.tag, guilds: client.guilds.cache.size, pid: process.pid },
      'Discord client ready (run only one bot instance per DISCORD_TOKEN)',
    );
    const poller = startHivePoller(client, ctx, ctx.poller);
    onShutdown(() => poller.stop());
    const instagramScheduler = startInstagramDailyScheduler(client, ctx);
    onShutdown(() => instagramScheduler.stop());
  });

  client.on(Events.InteractionCreate, (interaction) => {
    void routeInteraction(interaction, ctx);
  });

  return client;
}
