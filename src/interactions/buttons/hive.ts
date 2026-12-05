import { type ButtonInteraction, MessageFlags } from 'discord.js';
import type { AppContext } from '../../app/context.js';
import { parseHiveItem } from '../../features/alerts/parse-item.js';
import { AlertService } from '../../features/alerts/service.js';
import { parseHiveCustomId } from '../customId.js';

const HIVE_BUTTON_ACTIONS = new Set(['resolved', 'snooze']);

type HiveButtonOptions = {
  /** Router already called deferUpdate */
  acknowledged?: boolean;
};

export async function handleHiveButton(
  interaction: ButtonInteraction,
  ctx: AppContext,
  options: HiveButtonOptions = {},
): Promise<void> {
  const parsed = parseHiveCustomId(interaction.customId);
  if (!parsed) return;

  if (!HIVE_BUTTON_ACTIONS.has(parsed.action)) {
    await interaction.reply({ content: 'Unknown action.', flags: MessageFlags.Ephemeral });
    return;
  }

  const alertId = Number.parseInt(parsed.payload, 10);
  if (Number.isNaN(alertId)) {
    await interaction.followUp({
      content: 'Invalid alert reference.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const alert = await ctx.repos.alerts.getById(alertId);
  if (!alert) {
    await interaction.followUp({
      content: 'This alert is no longer active.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const item = parseHiveItem(alert.hive_json);
  const alerts = new AlertService(ctx);

  switch (parsed.action) {
    case 'resolved': {
      const ok = await ctx.repos.alerts.resolve(alertId, interaction.user.id);
      if (!ok) {
        await interaction.followUp({
          content: alert.resolved_by
            ? `Already resolved by <@${alert.resolved_by}>.`
            : 'This alert was already updated.',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      await ctx.repos.alertEvents.insert({
        alert_id: alertId,
        event_type: 'resolved',
        actor_id: interaction.user.id,
      });
      await ctx.repos.incidents.markDiscordResolved(alert.fingerprint, interaction.user.id);
      let edited = false;
      if (item) {
        edited = await alerts.editAlertMessage(
          interaction.client,
          alert,
          item,
          'resolved',
          interaction.user.id,
          interaction,
        );
      }
      if (!edited) {
        await interaction.followUp({
          content:
            'Marked as resolved in the database, but the channel message could not be updated. Check bot permissions (View/Send/Manage Messages).',
          flags: MessageFlags.Ephemeral,
        });
      }
      return;
    }
    case 'snooze': {
      const until = new Date(Date.now() + ctx.env.SNOOZE_MINUTES * 60_000);
      const ok = await ctx.repos.alerts.snooze(alertId, until);
      if (!ok) {
        await interaction.followUp({
          content: 'Only open alerts can be snoozed.',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      await ctx.repos.alertEvents.insert({
        alert_id: alertId,
        event_type: 'snoozed',
        actor_id: interaction.user.id,
        payload_json: JSON.stringify({ until: until.toISOString() }),
      });
      if (item) {
        const edited = await alerts.editAlertMessage(interaction.client, alert, item, 'silenced');
        if (!edited) {
          await interaction.followUp({
            content: 'Snoozed in the database, but the channel message could not be updated.',
            flags: MessageFlags.Ephemeral,
          });
        }
      }
      return;
    }
    default:
      return;
  }
}