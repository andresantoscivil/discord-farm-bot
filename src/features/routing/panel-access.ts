import { type GuildMember, PermissionFlagsBits } from 'discord.js';
import type { AppContext } from '../../app/context.js';

export async function canManagePanel(
  ctx: AppContext,
  guildId: string,
  member: GuildMember | null,
): Promise<boolean> {
  if (!member) return false;
  const settings = await ctx.repos.guildSettings.get(guildId);
  const adminRoleId = settings?.admin_role_id;
  const hasManage = member.permissions.has(PermissionFlagsBits.ManageGuild);
  const hasAdminRole = Boolean(adminRoleId && member.roles.cache.has(adminRoleId));
  return hasManage || hasAdminRole;
}