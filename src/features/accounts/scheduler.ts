import type { Client } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { InstagramAccountCheckService } from './check-service.js';
import { getZonedClock, isPastScheduledTime } from './timezone.js';

export function startInstagramDailyScheduler(
  client: Client,
  ctx: AppContext,
): { stop: () => void } {
  const service = new InstagramAccountCheckService(ctx);
  let stopped = false;
  let inFlight = false;

  const tick = async () => {
    if (stopped || inFlight) return;
    inFlight = true;
    try {
      const clock = getZonedClock(new Date(), ctx.env.ACCOUNT_CHECK_TZ);
      if (!isPastScheduledTime(clock, ctx.env.ACCOUNT_CHECK_TIME)) return;
      await service.runDailyForAllGuilds(client, clock.dateKey);
    } catch (err) {
      ctx.log.error({ err }, 'Instagram daily scheduler tick failed');
    } finally {
      inFlight = false;
    }
  };

  const timer = setInterval(() => void tick(), 60_000);
  void tick();

  return {
    stop: () => {
      stopped = true;
      clearInterval(timer);
    },
  };
}