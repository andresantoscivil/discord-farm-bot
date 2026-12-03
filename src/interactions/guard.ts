import { type Interaction, MessageFlags } from 'discord.js';
import type { Logger } from '../core/logger.js';

const FALLBACK = 'Something went wrong. Try again in a moment.';

export async function withInteractionGuard(
  interaction: Interaction,
  log: Logger,
  handler: () => Promise<void>,
): Promise<void> {
  try {
    await handler();
  } catch (err) {
    log.error(
      { err, customId: 'customId' in interaction ? interaction.customId : undefined },
      'Interaction failed',
    );
    if (!interaction.isRepliable()) return;
    const payload = { content: FALLBACK, flags: MessageFlags.Ephemeral as const };
    try {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload);
      } else {
        await interaction.reply(payload);
      }
    } catch (replyErr) {
      log.error({ replyErr }, 'Failed to send interaction error reply');
    }
  }
}
