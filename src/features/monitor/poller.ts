import type { Client } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { HiveApiError, HiveClient } from '../../hive/client.js';
import { ReminderService } from '../alerts/reminder-service.js';
import { AlertService } from '../alerts/service.js';
import type { PollerState } from './poller-state.js';

const MAX_BACKOFF_MS = 5 * 60_000;
const BASE_BACKOFF_MS = 5_000;

export function startHivePoller(
  client: Client,
  ctx: AppContext,
  state: PollerState,
): { stop: () => void } {
  const hive = new HiveClient(ctx.env, ctx.log);
  const alerts = new AlertService(ctx);
  const reminders = new ReminderService(ctx);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const schedule = (delayMs: number) => {
    if (stopped) return;
    timer = setTimeout(() => void tick(), delayMs);
  };

  const tick = async () => {
    if (stopped || state.inFlight) {
      schedule(ctx.env.POLL_INTERVAL_MS);
      return;
    }

    if (!hive.configured) {
      schedule(ctx.env.POLL_INTERVAL_MS);
      return;
    }

    state.inFlight = true;
    try {
      const data = await hive.fetchAttention();
      state.lastSuccessAt = Date.now();
      state.lastErrorAt = null;
      state.lastErrorMessage = null;
      state.consecutiveFailures = 0;
      state.unreachableNoticeSent = false;
      state.itemCount = data.alertItems.length;

      await alerts.syncIncidents(data.stillOpenItems);
      await alerts.syncAttention(client, data.alertItems, data.stillOpenItems);
      try {
        const overview = await hive.fetchOverview();
        await alerts.syncChrisOfflinePhones(client, overview);
      } catch (overviewErr) {
        ctx.log.warn({ err: overviewErr }, 'Chris offline overview sync failed');
      }
      await reminders.processDueReminders(client);
      ctx.log.info(
        { redCount: data.alertItems.length, stillOpenCount: data.stillOpenItems.length },
        'Hive poller tick OK',
      );
      schedule(ctx.env.POLL_INTERVAL_MS);
    } catch (err) {
      state.lastErrorAt = Date.now();
      state.consecutiveFailures += 1;
      state.lastErrorMessage =
        err instanceof HiveApiError ? err.message : err instanceof Error ? err.message : 'Unknown error';
      ctx.log.warn(
        { err, failures: state.consecutiveFailures },
        'Hive poller tick failed',
      );

      if (
        state.consecutiveFailures >= alerts.unreachableThreshold() &&
        !state.unreachableNoticeSent
      ) {
        state.unreachableNoticeSent = true;
        await alerts.notifyHiveUnreachable(client).catch((noticeErr) => {
          ctx.log.error({ noticeErr }, 'Failed to post Hive unreachable notice');
        });
      }

      const backoff = Math.min(
        BASE_BACKOFF_MS * 2 ** (state.consecutiveFailures - 1),
        MAX_BACKOFF_MS,
      );
      schedule(backoff);
    } finally {
      state.inFlight = false;
    }
  };

  schedule(2_000);

  return {
    stop: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
  };
}