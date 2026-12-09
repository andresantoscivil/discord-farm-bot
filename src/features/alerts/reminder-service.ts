import type { TextChannel } from 'discord.js';
import type { Client } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { classifyAttention } from '../classify/classify.js';
import { resolveAlertMentions } from '../routing/mentions.js';
import { parseHiveItem } from './parse-item.js';
import { buildAlertEditOptions } from './build-message.js';
import { categoryLineFromAlert } from './category-line.js';

function formatDurationSince(postedAt: Date, now: Date): string {
  const min = Math.round((now.getTime() - postedAt.getTime()) / 60_000);
  if (min < 60) return `${min} minute(s)`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hour(s) ${m} minute(s)` : `${h} hour(s)`;
}

export class ReminderService {
  constructor(private readonly ctx: AppContext) {}

  async processDueReminders(client: Client): Promise<void> {
    const due = await this.ctx.repos.alerts.listDueReminders();
    for (const alert of due) {
      let advance;
      try {
        advance = await this.ctx.repos.alerts.tryAdvanceReminder(alert.id);
      } catch (err) {
        this.ctx.log.warn({ err, alertId: alert.id }, 'Reminder advance failed');
        continue;
      }
      if (!advance.ok) continue;

      const item = parseHiveItem(alert.hive_json);
      if (!item || !alert.guild_id || !alert.channel_id || !alert.message_id) continue;

      if (advance.action === 'ignored') {
        await this.ctx.repos.incidents.syncReminderState(alert.fingerprint, 3, new Date());
        await this.applyIgnoredCard(client, alert, item);
        continue;
      }

      const classification = classifyAttention(item);
      const userIds = await this.ctx.repos.groupMembers.userIdsForGroup(
        alert.guild_id,
        classification.alertGroup,
      );
      if (userIds.length === 0) continue;

      const channel = await this.fetchTextChannel(client, alert.guild_id, alert.channel_id);
      if (!channel) continue;

      const postedAt = new Date(alert.created_at);
      const duration = formatDurationSince(postedAt, new Date());
      const mentions = userIds.map((id) => `<@${id}>`).join(' ');
      const text = `Reminder ${advance.newCount}/3: still unresolved after ${duration}.\n${mentions}`;

      try {
        const msg = await channel.messages.fetch(alert.message_id);
        await msg.reply({
          content: text,
          allowedMentions: { users: userIds },
        });
        await this.ctx.repos.incidents.syncReminderState(
          alert.fingerprint,
          advance.newCount,
          null,
        );
        await this.ctx.repos.alertEvents.insert({
          alert_id: alert.id,
          event_type: 'reminder',
          payload_json: JSON.stringify({ n: advance.newCount }),
        });
      } catch (err) {
        this.ctx.log.warn({ err, alertId: alert.id }, 'Failed to send reminder');
      }
    }
  }

  private async applyIgnoredCard(
    client: Client,
    alert: {
      id: number;
      guild_id: string | null;
      channel_id: string | null;
      message_id: string | null;
      hive_json: string;
      category: string | null;
      subcategory: string | null;
    },
    item: NonNullable<ReturnType<typeof parseHiveItem>>,
  ): Promise<void> {
    if (!alert.guild_id || !alert.channel_id || !alert.message_id) return;
    const channel = await this.fetchTextChannel(client, alert.guild_id, alert.channel_id);
    if (!channel) return;

    const settings = await this.ctx.repos.guildSettings.get(alert.guild_id);
    const rules = await this.ctx.repos.routingRules.listByGuild(alert.guild_id);
    const classification = classifyAttention(item);
    const groupUserIds = await this.ctx.repos.groupMembers.userIdsForGroup(
      alert.guild_id,
      classification.alertGroup,
    );
    const mentions = resolveAlertMentions(item, groupUserIds, rules, settings);
    const fullAlert = await this.ctx.repos.alerts.getById(alert.id);
    if (!fullAlert) return;

    const options = buildAlertEditOptions(item, fullAlert, mentions, 'ignored', {
      categoryLine: categoryLineFromAlert(fullAlert),
    });

    try {
      const msg = await channel.messages.fetch(alert.message_id);
      await msg.edit(options);
    } catch (err) {
      this.ctx.log.warn({ err, alertId: alert.id }, 'Failed to mark alert ignored');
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
}
