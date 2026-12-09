import type { ButtonInteraction, Client, TextChannel } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { classifyAttention } from '../classify/classify.js';
import type { AttentionItem } from '../../hive/schemas.js';
import { diffAttention } from '../monitor/diff.js';
import { resolveAlertMentions, type MentionResolution } from '../routing/mentions.js';
import type { ClassificationResult } from '../classify/types.js';
import {
  buildAlertEditOptions,
  buildAlertMessageOptions,
  buildUnreachableNotice,
  type AlertDisplayMode,
} from './build-message.js';
import { categoryLineFromAlert } from './category-line.js';
import {
  buildChrisOfflineAttentionItem,
  CHRIS_OFFLINE_CLASSIFICATION,
} from './chris-offline.js';
import { shouldCreateAlertCard } from './post-policy.js';
import { parseHiveItem } from './parse-item.js';
import { canRepostAfterOperatorResolve } from './repost-policy.js';
import {
  chrisOfflineFingerprint,
  chrisPhonesOfflineAtLeast,
  CHRIS_OFFLINE_ALERT_PREFIX,
} from '../../hive/overview-policy.js';
import type { PhoneHubOverviewResponse } from '../../hive/schemas.js';

const AUTO_RESOLVE_ACTOR = 'hive-poller';

const UNREACHABLE_FAILURE_THRESHOLD = 3;

export class AlertService {
  constructor(private readonly ctx: AppContext) {}

  async syncIncidents(stillOpenItems: AttentionItem[]): Promise<void> {
    for (const item of stillOpenItems) {
      const classification = classifyAttention(item);
      await this.ctx.repos.incidents.upsertOpen(item, classification);
    }
    await this.ctx.repos.incidents.markClearedExcept(
      stillOpenItems.map((i) => i.fingerprint),
    );
  }

  async syncAttention(
    client: Client,
    alertItems: AttentionItem[],
    stillOpenItems: AttentionItem[],
  ): Promise<void> {
    const redFingerprints = new Set(alertItems.map((i) => i.fingerprint));

    if (!(await this.ctx.repos.monitoringBaseline.isBaselineSeeded())) {
      await this.ctx.repos.monitoringBaseline.seedBaseline(stillOpenItems.map((i) => i.fingerprint));
      const meta = await this.ctx.repos.monitoringBaseline.getMeta();
      this.ctx.log.info(
        {
          redCount: alertItems.length,
          stillOpenCount: stillOpenItems.length,
          baselineCount: meta.fingerprintCount,
        },
        'Hive monitoring baseline seeded (no channel posts this tick)',
      );
      return;
    }

    const baseline = await this.ctx.repos.monitoringBaseline.loadBaselineSet();
    const configured = await this.ctx.repos.guildSettings.listWithAlertChannel();
    if (configured.length === 0) {
      this.ctx.log.warn(
        'No alert channel configured; skipping alert posts. Use /farm-panel channel in Discord.',
      );
      return;
    }

    const openAlerts = await this.ctx.repos.alerts.listOpenOrSilenced();
    const openFps = openAlerts.map((a) => a.fingerprint);
    const { newFingerprints, clearedFingerprints, activeByFingerprint } = diffAttention(
      openFps,
      stillOpenItems,
    );

    await this.wakeExpiredSnoozes(client, openAlerts, activeByFingerprint);

    for (const fp of clearedFingerprints) {
      await this.ctx.repos.alerts.markHiveCleared(fp);
      const row = openAlerts.find((a) => a.fingerprint === fp);
      if (!row) continue;
      if (row.status === 'silenced' && row.silenced_until) {
        const until = new Date(row.silenced_until);
        if (until > new Date()) continue;
      }
      const ok = await this.ctx.repos.alerts.resolve(row.id, AUTO_RESOLVE_ACTOR);
      if (ok && row.channel_id && row.message_id) {
        const item = parseHiveItem(row.hive_json);
        await this.editAlertMessage(client, row, item, 'resolved', AUTO_RESOLVE_ACTOR);
      }
    }

    for (const fp of newFingerprints) {
      const item = activeByFingerprint.get(fp);
      if (!item) continue;
      if (!shouldCreateAlertCard(item, redFingerprints, baseline)) continue;

      const existing = await this.ctx.repos.alerts.getByFingerprint(fp);
      if (existing && !canRepostAfterOperatorResolve(existing)) {
        continue;
      }

      for (const settings of configured) {
        await this.createAndPost(client, settings.guild_id, item);
      }
    }
  }

  /** Operator test: post a fresh alert card for a live Hive item (bypasses baseline / duplicate skip). */
  async repostTestAlert(
    client: Client,
    guildId: string,
    item: AttentionItem,
  ): Promise<
    | {
        ok: true;
        alertId: number;
        channelId: string;
        messageId: string;
        classification: ClassificationResult;
        mentions: MentionResolution;
      }
    | { ok: false; message: string }
  > {
    const settings = await this.ctx.repos.guildSettings.get(guildId);
    if (!settings?.alert_channel_id) {
      return {
        ok: false,
        message: 'No alert channel configured. Use `/farm-panel channel` first.',
      };
    }

    const posted = await this.createAndPost(client, guildId, item, { forceRepost: true });
    if (!posted) {
      return {
        ok: false,
        message: 'Could not post to the alert channel (channel missing or bot lacks access).',
      };
    }
    return { ok: true, ...posted };
  }

  async syncChrisOfflinePhones(client: Client, overview: PhoneHubOverviewResponse): Promise<void> {
    const nowMs = Date.now();
    const phones = chrisPhonesOfflineAtLeast(overview, nowMs, undefined, (payload) => {
      this.ctx.log.warn(
        payload,
        'Chris offline phone in overview has no parseable offline duration (skipped alert)',
      );
    });
    const activeFingerprints = new Set(phones.map((p) => chrisOfflineFingerprint(p.phoneId)));

    const baseline = await this.ctx.repos.monitoringBaseline.isBaselineSeeded();
    if (!baseline) return;

    const configured = await this.ctx.repos.guildSettings.listWithAlertChannel();
    if (configured.length === 0) return;

    const openAlerts = await this.ctx.repos.alerts.listOpenOrSilenced();
    const openChrisOffline = openAlerts.filter((a) =>
      a.fingerprint.startsWith(CHRIS_OFFLINE_ALERT_PREFIX),
    );

    for (const row of openChrisOffline) {
      if (activeFingerprints.has(row.fingerprint)) continue;
      const ok = await this.ctx.repos.alerts.resolve(row.id, AUTO_RESOLVE_ACTOR);
      if (!ok) continue;
      const item = parseHiveItem(row.hive_json);
      if (item) {
        await this.editAlertMessage(client, row, item, 'resolved', AUTO_RESOLVE_ACTOR);
      }
    }

    for (const phone of phones) {
      const item = buildChrisOfflineAttentionItem(phone, this.ctx.env, nowMs);
      const existing = await this.ctx.repos.alerts.getByFingerprint(item.fingerprint);
      if (existing?.message_id && existing.status === 'open') {
        await this.ctx.repos.alerts.openFromHive({
          fingerprint: item.fingerprint,
          guildId: existing.guild_id ?? configured[0]!.guild_id,
          title: `${item.farmName} — ${item.errorLabel ?? item.errorType}`,
          detailUrl: item.detailUrl,
          hiveJson: JSON.stringify(item),
          classification: CHRIS_OFFLINE_CLASSIFICATION,
        });
        continue;
      }
      if (existing && !canRepostAfterOperatorResolve(existing)) continue;

      for (const settings of configured) {
        await this.createAndPost(client, settings.guild_id, item, {
          classification: CHRIS_OFFLINE_CLASSIFICATION,
        });
      }
    }
  }

  async notifyHiveUnreachable(client: Client): Promise<void> {
    const configured = await this.ctx.repos.guildSettings.listWithAlertChannel();
    for (const settings of configured) {
      const channel = await this.fetchTextChannel(client, settings.guild_id, settings.alert_channel_id!);
      if (!channel) continue;
      await channel.send(buildUnreachableNotice());
    }
  }

  private async wakeExpiredSnoozes(
    client: Client,
    openAlerts: Awaited<ReturnType<AppContext['repos']['alerts']['listOpenOrSilenced']>>,
    activeByFingerprint: Map<string, AttentionItem>,
  ): Promise<void> {
    const now = new Date();
    for (const row of openAlerts) {
      if (row.status !== 'silenced' || !row.silenced_until) continue;
      if (new Date(row.silenced_until) > now) continue;
      const item = activeByFingerprint.get(row.fingerprint);
      if (!item) continue;
      const ok = await this.ctx.repos.alerts.wakeFromSnooze(row.id);
      if (!ok) continue;
      await this.ctx.repos.alertEvents.insert({
        alert_id: row.id,
        event_type: 'snooze_ended',
      });
      await this.editAlertMessage(client, row, item, 'open');
    }
  }

  private async createAndPost(
    client: Client,
    guildId: string,
    item: AttentionItem,
    options?: { forceRepost?: boolean; classification?: ClassificationResult },
  ): Promise<{
    alertId: number;
    channelId: string;
    messageId: string;
    classification: ClassificationResult;
    mentions: MentionResolution;
  } | null> {
    const settings = await this.ctx.repos.guildSettings.get(guildId);
    if (!settings?.alert_channel_id) return null;

    const classification = options?.classification ?? classifyAttention(item);
    const rules = await this.ctx.repos.routingRules.listByGuild(guildId);
    const groupUserIds = await this.ctx.repos.groupMembers.userIdsForGroup(
      guildId,
      classification.alertGroup,
    );
    const mentions = resolveAlertMentions(item, groupUserIds, rules, settings);
    const categoryLine = `Category: ${classification.category} / ${classification.subcategory}`;

    const alertId = await this.ctx.repos.alerts.openFromHive({
      fingerprint: item.fingerprint,
      guildId,
      title: `${item.farmName} — ${item.errorLabel ?? item.errorType}`,
      detailUrl: item.detailUrl,
      hiveJson: JSON.stringify(item),
      classification,
    });

    const row = await this.ctx.repos.alerts.getById(alertId);
    if (!options?.forceRepost && row?.message_id && row.status === 'open') return null;

    const channel = await this.fetchTextChannel(client, guildId, settings.alert_channel_id);
    if (!channel) {
      this.ctx.log.warn({ guildId }, 'Alert channel not found');
      return null;
    }

    const message = await channel.send(
      buildAlertMessageOptions(item, alertId, mentions, categoryLine),
    );
    await this.ctx.repos.alerts.setDiscordMessage(alertId, guildId, channel.id, message.id);
    if (mentions.userIds.length > 0) {
      await this.ctx.repos.alerts.setMentionedUsers(alertId, mentions.userIds);
      await this.ctx.repos.incidents.setMentionedUsers(item.fingerprint, mentions.userIds);
    }
    await this.ctx.repos.incidents.upsertOpen(item, classification, alertId);
    await this.ctx.repos.alertEvents.insert({
      alert_id: alertId,
      event_type: 'posted',
      payload_json: JSON.stringify({
        fingerprint: item.fingerprint,
        group: classification.alertGroup,
        manualRepost: Boolean(options?.forceRepost),
      }),
    });

    return {
      alertId,
      channelId: channel.id,
      messageId: message.id,
      classification,
      mentions,
    };
  }

  async editAlertMessage(
    client: Client,
    alert: { id: number; guild_id: string | null; channel_id: string | null; message_id: string | null; hive_json: string },
    item: AttentionItem | undefined,
    mode: AlertDisplayMode,
    resolvedBy?: string,
    buttonInteraction?: ButtonInteraction,
  ): Promise<boolean> {
    if (!alert.guild_id || !alert.channel_id || !alert.message_id || !item) return false;

    const settings = await this.ctx.repos.guildSettings.get(alert.guild_id);
    const rules = await this.ctx.repos.routingRules.listByGuild(alert.guild_id);
    const classification = classifyAttention(item);
    const groupUserIds = await this.ctx.repos.groupMembers.userIdsForGroup(
      alert.guild_id,
      classification.alertGroup,
    );
    const mentions = resolveAlertMentions(item, groupUserIds, rules, settings);

    const channel = await this.fetchTextChannel(client, alert.guild_id, alert.channel_id);
    if (!channel) {
      this.ctx.log.warn({ alertId: alert.id }, 'Alert channel not found for edit');
      return false;
    }

    const fullAlert = await this.ctx.repos.alerts.getById(alert.id);
    if (!fullAlert) return false;

    const displayMode: AlertDisplayMode =
      mode === 'resolved' || fullAlert.status === 'resolved'
        ? 'resolved'
        : fullAlert.ignored_at
          ? 'ignored'
          : mode;

    const options = buildAlertEditOptions(item, fullAlert, mentions, displayMode, {
      resolvedBy,
      categoryLine: categoryLineFromAlert(fullAlert),
    });

    try {
      if (
        buttonInteraction?.message &&
        buttonInteraction.message.id === alert.message_id
      ) {
        await buttonInteraction.message.edit(options);
        return true;
      }
      const msg = await channel.messages.fetch(alert.message_id);
      await msg.edit(options);
      return true;
    } catch (err) {
      this.ctx.log.error({ err, alertId: alert.id }, 'Failed to edit alert message');
      return false;
    }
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

  unreachableThreshold(): number {
    return UNREACHABLE_FAILURE_THRESHOLD;
  }
}