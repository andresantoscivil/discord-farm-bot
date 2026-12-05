import { type ChatInputCommandInteraction, GuildMember, MessageFlags } from 'discord.js';
import type { AppContext } from '../app/context.js';
import { AlertService } from '../features/alerts/service.js';
import { canManagePanel } from '../features/routing/panel-access.js';
import { HiveApiError, HiveClient } from '../hive/client.js';

function mentionPreview(mentions: { mentionLine: string }): string {
  const line = mentions.mentionLine.trim();
  return line.length > 0 ? line : '_No mentions resolved._';
}

export async function handleRepostAlertCommand(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
): Promise<void> {
  if (!interaction.inGuild()) {
    const text = 'Use this command in a server.';
    if (interaction.deferred) {
      await interaction.editReply({ content: text });
    } else {
      await interaction.reply({ content: text, flags: MessageFlags.Ephemeral });
    }
    return;
  }

  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  }

  const guildId = interaction.guildId;
  const member = interaction.member instanceof GuildMember ? interaction.member : null;
  if (!(await canManagePanel(ctx, guildId, member))) {
    await interaction.editReply({
      content: 'You need Manage Server permission or the configured admin role.',
    });
    return;
  }

  const attentionId = interaction.options.getInteger('attention_id', true);
  const fingerprint = `attn:${attentionId}`;

  const hive = new HiveClient(ctx.env, ctx.log);
  if (!hive.configured) {
    await interaction.editReply({
      content: 'Hive credentials are not configured (`HIVE_USERNAME` / `HIVE_PASSWORD`).',
    });
    return;
  }

  try {
    const data = await hive.fetchAttention();
    const item = data.stillOpenItems.find((i) => i.fingerprint === fingerprint);
    if (!item) {
      await interaction.editReply({
        content: `No open Hive item with id **${attentionId}** right now. Use \`/farm-oldproblems\` for current ids.`,
      });
      return;
    }

    const alerts = new AlertService(ctx);
    const client = interaction.client;
    const result = await alerts.repostTestAlert(client, guildId, item);
    if (!result.ok) {
      await interaction.editReply({ content: result.message });
      return;
    }

    const { classification, mentions, channelId, messageId, alertId } = result;
    const jump = `https://discord.com/channels/${guildId}/${channelId}/${messageId}`;
    const body = [
      `**Test alert posted** (alert #${alertId})`,
      `Hive item **#${attentionId}** · group **${classification.alertGroup}**`,
      `Category: ${classification.category} / ${classification.subcategory}`,
      `Mentions: ${mentionPreview(mentions)}`,
      `[Open message](${jump})`,
      '_Does not change Hive baseline. A previous alert message for this item may still exist in the channel._',
    ].join('\n');

    await interaction.editReply({ content: body });
  } catch (err) {
    const message =
      err instanceof HiveApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Unknown error';
    await interaction.editReply({
      content: `Could not repost alert: ${message}`,
    });
  }
}