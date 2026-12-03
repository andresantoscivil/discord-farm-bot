import { type Interaction, MessageFlags } from 'discord.js';
import type { AppContext } from '../app/context.js';
import { handlePanelCommand } from '../commands/panel.js';
import { handleStatusCommand } from '../commands/status.js';
import { handleHiveButton } from './buttons/hive.js';
import { parseHiveCustomId } from './customId.js';
import { withInteractionGuard } from './guard.js';

export async function routeInteraction(interaction: Interaction, ctx: AppContext): Promise<void> {
  await withInteractionGuard(interaction, ctx.log, async () => {
    if (interaction.isChatInputCommand()) {
      switch (interaction.commandName) {
        case 'status':
          await handleStatusCommand(interaction, ctx);
          return;
        case 'panel':
          await handlePanelCommand(interaction, ctx);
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

    if (interaction.isButton() && parseHiveCustomId(interaction.customId)) {
      await handleHiveButton(interaction, ctx);
    }
  });
}
