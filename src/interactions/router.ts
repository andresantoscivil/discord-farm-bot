import { type ChatInputCommandInteraction, type Interaction, MessageFlags } from 'discord.js';
import type { AppContext } from '../app/context.js';
import { SLASH_COMMANDS } from '../commands/names.js';
import { handleAnalyticsCommand } from '../commands/analytics.js';
import { handleOldProblemsCommand } from '../commands/old-problems.js';
import { handleRepostAlertCommand } from '../commands/repost-alert.js';
import { handlePanelCommand } from '../commands/panel.js';
import { handleSetPersonModalSubmit } from '../commands/set-person-modal.js';
import { handleStatusCommand } from '../commands/status.js';
import { handleFarmAccountsCommand } from '../commands/farm-accounts.js';
import {
  handleFarmAccountsImportModalSubmit,
  openFarmAccountsImportModal,
} from '../commands/farm-accounts-import-modal.js';
import { handleHiveButton } from './buttons/hive.js';
import { parseHiveCustomId } from './customId.js';
import { withInteractionGuard } from './guard.js';

const HIVE_BUTTON_ACTIONS = new Set(['resolved', 'snooze']);

async function deferEphemeralSlash(interaction: ChatInputCommandInteraction): Promise<void> {
  if (interaction.deferred || interaction.replied) return;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
}

function isHiveActionButton(interaction: Interaction): boolean {
  if (!interaction.isButton()) return false;
  const parsed = parseHiveCustomId(interaction.customId);
  return Boolean(parsed && HIVE_BUTTON_ACTIONS.has(parsed.action));
}

/** Acknowledge button clicks before guard/DB (3s Discord limit). */
async function acknowledgeHiveButton(interaction: Interaction, ctx: AppContext): Promise<boolean> {
  if (!interaction.isButton() || !isHiveActionButton(interaction)) return false;
  if (interaction.deferred || interaction.replied) return true;
  try {
    await interaction.deferUpdate();
    return true;
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? (err as { code: number }).code : null;
    ctx.log.error(
      { err, pid: process.pid, code },
      'Button ack failed — stop duplicate npm start / PM2 instances (one token = one process)',
    );
    return false;
  }
}

export async function routeInteraction(interaction: Interaction, ctx: AppContext): Promise<void> {
  const hiveButton = isHiveActionButton(interaction);
  if (hiveButton) {
    const acked = await acknowledgeHiveButton(interaction, ctx);
    if (!acked) return;
  }

  await withInteractionGuard(interaction, ctx.log, async () => {
    if (interaction.isChatInputCommand()) {
      switch (interaction.commandName) {
        case SLASH_COMMANDS.status:
          await deferEphemeralSlash(interaction);
          await handleStatusCommand(interaction, ctx);
          return;
        case SLASH_COMMANDS.panel:
          if (interaction.options.getSubcommand(false) !== 'set-person') {
            await deferEphemeralSlash(interaction);
          }
          await handlePanelCommand(interaction, ctx);
          return;
        case SLASH_COMMANDS.oldProblems:
          await deferEphemeralSlash(interaction);
          await handleOldProblemsCommand(interaction, ctx);
          return;
        case SLASH_COMMANDS.repostAlert:
          await deferEphemeralSlash(interaction);
          await handleRepostAlertCommand(interaction, ctx);
          return;
        case SLASH_COMMANDS.analytics:
          await deferEphemeralSlash(interaction);
          await handleAnalyticsCommand(interaction, ctx);
          return;
        case SLASH_COMMANDS.accounts:
          if (interaction.options.getSubcommand(false) === 'import') {
            if (!interaction.inGuild()) {
              await interaction.reply({
                content: 'Use this command in a server.',
                flags: MessageFlags.Ephemeral,
              });
              return;
            }
            await openFarmAccountsImportModal(interaction, ctx, interaction.guildId);
            return;
          }
          await deferEphemeralSlash(interaction);
          await handleFarmAccountsCommand(interaction, ctx);
          return;
        default:
          if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
              content: 'Unknown command.',
              flags: MessageFlags.Ephemeral,
            });
          }
      }
      return;
    }

    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith('hive:set-person:')) {
        await handleSetPersonModalSubmit(interaction, ctx);
        return;
      }
      if (interaction.customId.startsWith('hive:accounts-import:')) {
        await handleFarmAccountsImportModalSubmit(interaction, ctx);
        return;
      }
    }

    if (interaction.isButton() && hiveButton) {
      await handleHiveButton(interaction, ctx, { acknowledged: true });
    }
  });
}