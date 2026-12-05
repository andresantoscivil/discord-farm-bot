import { type ChatInputCommandInteraction, GuildMember, MessageFlags } from 'discord.js';
import type { AppContext } from '../app/context.js';
import { HiveApiError, HiveClient } from '../hive/client.js';
import { canManagePanel } from '../features/routing/panel-access.js';
import { formatOldProblemsReply } from './format-old-problems.js';

export async function handleOldProblemsCommand(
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

  const count = interaction.options.getInteger('count', true);
  const hive = new HiveClient(ctx.env, ctx.log);
  if (!hive.configured) {
    await interaction.editReply({
      content: 'Hive credentials are not configured (`HIVE_USERNAME` / `HIVE_PASSWORD`).',
    });
    return;
  }

  try {
    const data = await hive.fetchAttention();
    const slice = data.alertItems.slice(0, count);
    const autoUrl = new URL('/auto', ctx.env.HIVE_BASE_URL).href;
    const body = formatOldProblemsReply(slice, autoUrl);
    const content = body.length > 2000 ? `${body.slice(0, 1997)}…` : body;
    await interaction.editReply({ content });
  } catch (err) {
    const message =
      err instanceof HiveApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Unknown error';
    await interaction.editReply({
      content: `Could not fetch Hive attention: ${message}`,
    });
  }
}