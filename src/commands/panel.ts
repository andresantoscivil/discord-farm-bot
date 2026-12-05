import {
  type ChatInputCommandInteraction,
  ChannelType,
  GuildMember,
  MessageFlags,
} from 'discord.js';
import type { AppContext } from '../app/context.js';
import { alertGroupLabel, isAlertGroup } from '../features/classify/alert-groups.js';
import { canManagePanel } from '../features/routing/panel-access.js';
import { openSetPersonModal } from './set-person-modal.js';

export async function handlePanelCommand(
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

  const guildId = interaction.guildId;
  const sub = interaction.options.getSubcommand(true);

  if (sub === 'set-person') {
    await openSetPersonModal(interaction, ctx, guildId);
    return;
  }

  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  }

  const member = interaction.member instanceof GuildMember ? interaction.member : null;
  if (!(await canManagePanel(ctx, guildId, member))) {
    await interaction.editReply({
      content: 'You need Manage Server permission or the configured admin role.',
    });
    return;
  }

  switch (sub) {
    case 'view':
      await handleView(interaction, ctx, guildId);
      return;
    case 'channel':
      await handleChannel(interaction, ctx, guildId);
      return;
    case 'fallback-role':
      await handleFallbackRole(interaction, ctx, guildId);
      return;
    case 'admin-role':
      await handleAdminRole(interaction, ctx, guildId);
      return;
    case 'add-rule':
      await handleAddRule(interaction, ctx, guildId);
      return;
    case 'remove-rule':
      await handleRemoveRule(interaction, ctx, guildId);
      return;
    case 'remove-person':
      await handleRemovePerson(interaction, ctx, guildId);
      return;
    default:
      await interaction.editReply({ content: 'Unknown panel action.' });
  }
}

async function handleView(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const settings = await ctx.repos.guildSettings.get(guildId);
  const rules = await ctx.repos.routingRules.listByGuild(guildId);
  const people = await ctx.repos.people.listByGuild(guildId);
  const groupMembers = await ctx.repos.groupMembers.listByGuild(guildId);

  const channelLine = settings?.alert_channel_id
    ? `<#${settings.alert_channel_id}>`
    : '_Not set — use `/farm-panel channel`._';
  const fallbackLine = settings?.fallback_role_id
    ? `<@&${settings.fallback_role_id}>`
    : '_Not set_';
  const adminLine = settings?.admin_role_id ? `<@&${settings.admin_role_id}>` : '_Not set_';

  const rulesBlock =
    rules.length === 0
      ? '_No rules yet — use `/farm-panel add-rule`._'
      : rules
          .map(
            (r) =>
              `- **#${r.id}** \`${r.match_type}\`=\`${r.match_value}\` → ${
                r.target_type === 'role' ? `<@&${r.target_id}>` : `<@${r.target_id}>`
              } (priority ${r.priority})`,
          )
          .join('\n');

  const groupsByUser = new Map<string, string[]>();
  for (const row of groupMembers) {
    const list = groupsByUser.get(row.user_id) ?? [];
    const title = isAlertGroup(row.alert_group)
      ? alertGroupLabel(row.alert_group)
      : row.alert_group;
    list.push(title);
    groupsByUser.set(row.user_id, list);
  }

  const peopleBlock =
    people.length === 0
      ? '_No one registered — `/farm-panel set-person` (pick user, then fill the form)._'
      : people
          .map((p) => {
            const groups = groupsByUser.get(p.user_id);
            const groupText = groups?.length ? groups.join(', ') : '_no groups_';
            return `- <@${p.user_id}> — \`${p.label}\` — ${groupText}`;
          })
          .join('\n');

  await interaction.editReply({
    content: [
      '**Farm panel settings**',
      `- Alert channel: ${channelLine}`,
      `- Fallback role: ${fallbackLine}`,
      `- Admin role: ${adminLine}`,
      '',
      '**Mention people** (`/farm-panel set-person`)',
      peopleBlock,
      '',
      '**Routing rules**',
      rulesBlock,
    ].join('\n'),
  });
}

async function handleChannel(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const channel = interaction.options.getChannel('channel', true);
  if (
    channel.type !== ChannelType.GuildText &&
    channel.type !== ChannelType.GuildAnnouncement
  ) {
    await interaction.editReply({ content: 'Choose a text or announcement channel.' });
    return;
  }

  await ctx.repos.guildSettings.upsert(guildId, { alert_channel_id: channel.id });
  await interaction.editReply({
    content: `Alert channel set to <#${channel.id}>. New Hive items will post here once \`HIVE_USERNAME\` and \`HIVE_PASSWORD\` are configured.`,
  });
}

async function handleFallbackRole(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const role = interaction.options.getRole('role', true);
  await ctx.repos.guildSettings.upsert(guildId, { fallback_role_id: role.id });
  await interaction.editReply({ content: `Fallback mention role set to ${role}.` });
}

async function handleAdminRole(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const role = interaction.options.getRole('role', true);
  await ctx.repos.guildSettings.upsert(guildId, { admin_role_id: role.id });
  await interaction.editReply({ content: `Admin role set to ${role}.` });
}

async function handleAddRule(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const matchType = interaction.options.getString('match_type', true) as 'farm' | 'error_type';
  const matchValue = interaction.options.getString('match_value', true).trim();
  const role = interaction.options.getRole('role');
  const user = interaction.options.getUser('user');

  if (!role && !user) {
    await interaction.editReply({ content: 'Provide a role, a user, or both.' });
    return;
  }

  const created: string[] = [];
  if (role) {
    const id = await ctx.repos.routingRules.upsert({
      guild_id: guildId,
      match_type: matchType,
      match_value: matchValue,
      target_type: 'role',
      target_id: role.id,
      priority: 0,
    });
    created.push(`role rule #${id} → ${role}`);
  }
  if (user) {
    const id = await ctx.repos.routingRules.upsert({
      guild_id: guildId,
      match_type: matchType,
      match_value: matchValue,
      target_type: 'user',
      target_id: user.id,
      priority: 0,
    });
    created.push(`user rule #${id} → ${user}`);
  }

  await interaction.editReply({
    content: `Added ${created.join(' and ')} for \`${matchType}\` = \`${matchValue}\`.`,
  });
}

async function handleRemovePerson(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const user = interaction.options.getUser('user', true);
  await ctx.repos.groupMembers.removeAllForUser(guildId, user.id);
  const ok = await ctx.repos.people.deleteByUserId(guildId, user.id);
  await interaction.editReply({
    content: ok ? `Removed ${user} from mention routing.` : `${user} was not registered.`,
  });
}

async function handleRemoveRule(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const ruleId = interaction.options.getInteger('rule_id', true);
  const ok = await ctx.repos.routingRules.deleteById(guildId, ruleId);
  await interaction.editReply({
    content: ok ? `Removed rule #${ruleId}.` : `No rule #${ruleId} found for this server.`,
  });
}