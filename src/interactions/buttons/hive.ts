import { type ButtonInteraction, MessageFlags } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { parseHiveCustomId } from '../customId.js';

export async function handleHiveButton(
  interaction: ButtonInteraction,
  ctx: AppContext,
): Promise<void> {
  const parsed = parseHiveCustomId(interaction.customId);
  if (!parsed) return;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const alertId = Number.parseInt(parsed.payload, 10);
  if (Number.isNaN(alertId)) {
    await interaction.editReply({ content: 'Invalid alert reference.' });
    return;
  }

  const alert = await ctx.repos.alerts.getById(alertId);
  if (!alert) {
    await interaction.editReply({ content: 'This alert is no longer active.' });
    return;
  }

  switch (parsed.action) {
    case 'resolved': {
      const ok = await ctx.repos.alerts.resolve(alertId, interaction.user.id);
      if (!ok) {
        await interaction.editReply({
          content: alert.resolved_by
            ? `Already resolved by <@${alert.resolved_by}>.`
            : 'This alert was already updated.',
        });
        return;
      }
      await ctx.repos.alertEvents.insert({
        alert_id: alertId,
        event_type: 'resolved',
        actor_id: interaction.user.id,
      });
      await interaction.editReply({ content: 'Marked as resolved.' });
      return;
    }
    case 'snooze':
      await interaction.editReply({
        content: 'Snooze will be available after T-005 (not implemented yet).',
      });
      return;
    default:
      await interaction.editReply({ content: 'Unknown action.' });
  }
}
