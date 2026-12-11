import type { Client, TextChannel } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { TikHubClient } from '../../tikhub/client.js';
import { dateFromNewestPostMs } from '../../tikhub/parse-post-times.js';
import {
  buildInstagramSummaryMessage,
  classifyAccountResults,
  type AccountCheckOutcome,
} from './build-summary.js';

const JOB_NAME = 'instagram_inactivity_check';
const CHECK_GAP_MS = 400;

export class InstagramAccountCheckService {
  private readonly tikhub: TikHubClient;

  constructor(private readonly ctx: AppContext) {
    this.tikhub = new TikHubClient(ctx.env, ctx.log);
  }

  async runDailyForAllGuilds(client: Client, runDay: string): Promise<void> {
    if (!this.tikhub.configured) {
      this.ctx.log.warn('TIKHUB_API_KEY not set; skipping Instagram daily check');
      return;
    }

    const claimed = await this.ctx.repos.dailyJobRuns.tryClaim(JOB_NAME, runDay);
    if (!claimed) {
      this.ctx.log.debug({ runDay }, 'Instagram daily check already claimed for today');
      return;
    }

    const guildIds = await this.ctx.repos.instagramAccounts.listGuildIdsWithAccounts();
    for (const guildId of guildIds) {
      try {
        await this.runForGuild(client, guildId);
      } catch (err) {
        this.ctx.log.error({ err, guildId }, 'Instagram check failed for guild');
      }
    }
  }

  async runForGuild(
    client: Client,
    guildId: string,
  ): Promise<{ ok: true; outcome: AccountCheckOutcome } | { ok: false; message: string }> {
    if (!this.tikhub.configured) {
      return { ok: false, message: '`TIKHUB_API_KEY` is not configured on the bot.' };
    }

    const settings = await this.ctx.repos.guildSettings.get(guildId);
    if (!settings?.alert_channel_id) {
      return { ok: false, message: 'No alert channel configured. Use `/farm-panel channel` first.' };
    }

    const accounts = await this.ctx.repos.instagramAccounts.listByGuild(guildId);
    if (accounts.length === 0) {
      return { ok: false, message: 'No Instagram accounts on the roster. Use `/farm-accounts add`.' };
    }

    const nowMs = Date.now();
    const results: Array<
      | { username: string; ok: true; newestPostMs: number | null }
      | { username: string; ok: false; error: string }
    > = [];

    for (const account of accounts) {
      const fetched = await this.tikhub.fetchInstagramNewestPostMs(account.username);
      if (fetched.ok) {
        results.push({
          username: account.username,
          ok: true,
          newestPostMs: fetched.newestPostMs,
        });
        await this.ctx.repos.instagramAccounts.recordCheck(guildId, account.username, {
          lastPostAt: dateFromNewestPostMs(fetched.newestPostMs, nowMs),
          lastError: null,
        });
      } else {
        results.push({ username: account.username, ok: false, error: fetched.error });
        await this.ctx.repos.instagramAccounts.recordCheck(guildId, account.username, {
          lastPostAt: null,
          lastError: fetched.error,
        });
      }
      await sleep(CHECK_GAP_MS);
    }

    const outcome = classifyAccountResults(accounts, results, nowMs);
    const groupUserIds = await this.ctx.repos.groupMembers.userIdsForGroup(guildId, 'g1_posting');
    const mentionLine =
      groupUserIds.length > 0
        ? groupUserIds.map((id) => `<@${id}>`).join(' ')
        : '_No G1 Posting people configured — use `/farm-panel set-person`._';

    const channel = await this.fetchTextChannel(client, guildId, settings.alert_channel_id);
    if (!channel) {
      return { ok: false, message: 'Alert channel not found or bot lacks access.' };
    }

    const message = buildInstagramSummaryMessage(outcome, mentionLine, nowMs);
    try {
      await channel.send({
        ...message,
        allowedMentions: { users: groupUserIds },
      });
    } catch (err) {
      const detail = discordErrorDetail(err);
      this.ctx.log.error({ err, guildId, detail }, 'Instagram summary channel send failed');
      return {
        ok: false,
        message: `Could not post to the alert channel. Check bot permissions (Send Messages, View Channel). ${detail}`,
      };
    }

    this.ctx.log.info(
      {
        guildId,
        inactive: outcome.inactive.length,
        errors: outcome.errors.length,
        active: outcome.activeCount,
      },
      'Instagram inactivity summary posted',
    );

    return { ok: true, outcome };
  }

  private async fetchTextChannel(
    client: Client,
    guildId: string,
    channelId: string,
  ): Promise<TextChannel | null> {
    const guild = await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) return null;
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (!channel?.isTextBased() || channel.isDMBased()) return null;
    return channel as TextChannel;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function discordErrorDetail(err: unknown): string {
  if (err && typeof err === 'object') {
    const rec = err as { message?: string; code?: number };
    if (rec.message) {
      return rec.code ? `${rec.message} (code ${rec.code})` : rec.message;
    }
  }
  return 'Discord API error';
}

export { JOB_NAME };