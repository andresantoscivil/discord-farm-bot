import {
  type ChatInputCommandInteraction,
  GuildMember,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';
import type { AppContext } from '../app/context.js';

export async function handlePanelCommand(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
): Promise<void> {
  if (!interaction.inGuild()) {
    await interaction.reply({
      content: 'Use this command in a server.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const settings = await ctx.repos.guildSettings.get(interaction.guildId);
  const adminRoleId = settings?.admin_role_id;

  let hasManage = false;
  let hasAdminRole = false;
  if (interaction.member instanceof GuildMember) {
    hasManage = interaction.member.permissions.has(PermissionFlagsBits.ManageGuild);
    hasAdminRole = Boolean(adminRoleId && interaction.member.roles.cache.has(adminRoleId));
  }

  if (!hasManage && !hasAdminRole) {
    await interaction.editReply({
      content: 'You need Manage Server permission or the configured admin role.',
    });
    return;
  }

  await interaction.editReply({
    content: 'Panel configuration UI arrives in T-006. Routing rules API is ready in the database.',
  });
}
