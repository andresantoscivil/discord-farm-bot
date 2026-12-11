import { type ChatInputCommandInteraction, GuildMember } from 'discord.js';
import type { AppContext } from '../app/context.js';
import { InstagramAccountCheckService } from '../features/accounts/check-service.js';
import {
  reportableCheckErrors,
  reportableInactiveRows,
  suppressedNoPostInactiveCount,
  suppressedNotFoundErrorCount,
} from '../features/accounts/build-summary.js';
import { canManagePanel } from '../features/routing/panel-access.js';
import { formatAgeSince } from '../tikhub/parse-post-times.js';

export async function handleFarmAccountsCommand(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
): Promise<void> {
  if (!interaction.inGuild()) {
    await interaction.editReply({ content: 'Use this command in a server.' });
    return;
  }

  const guildId = interaction.guildId;
  const member = interaction.member instanceof GuildMember ? interaction.member : null;
  if (!(await canManagePanel(ctx, guildId, member))) {
    await interaction.editReply({
      content: 'You need Manage Server permission or the configured admin role.',
    });
    return;
  }

  const sub = interaction.options.getSubcommand(true);

  switch (sub) {
    case 'add':
      await handleAdd(interaction, ctx, guildId);
      return;
    case 'remove':
      await handleRemove(interaction, ctx, guildId);
      return;
    case 'list':
      await handleList(interaction, ctx, guildId);
      return;
    case 'check-now':
      await handleCheckNow(interaction, ctx, guildId);
      return;
    default:
      await interaction.editReply({ content: 'Unknown subcommand.' });
  }
}

async function handleAdd(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const username = interaction.options.getString('username', true);
  const result = await ctx.repos.instagramAccounts.add(guildId, username);
  if (!result.ok) {
    const message =
      result.reason === 'limit'
        ? 'This server reached the maximum of 200 monitored Instagram accounts.'
        : 'That username is already on the roster (or invalid).';
    await interaction.editReply({ content: message });
    return;
  }
  const normalized = username.trim().replace(/^@+/, '').toLowerCase();
  await interaction.editReply({
    content: `Added @${normalized} to the daily Instagram check roster.`,
  });
}

async function handleRemove(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const username = interaction.options.getString('username', true);
  const ok = await ctx.repos.instagramAccounts.remove(guildId, username);
  await interaction.editReply({
    content: ok
      ? `Removed @${username.trim().replace(/^@+/, '').toLowerCase()} from the roster.`
      : 'That username was not on the roster.',
  });
}

async function handleList(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const rows = await ctx.repos.instagramAccounts.listByGuild(guildId);
  if (rows.length === 0) {
    await interaction.editReply({
      content:
        'No Instagram accounts yet. Use `/farm-accounts import` to paste a list, or `/farm-accounts add`.',
    });
    return;
  }

  const now = Date.now();
  const lines = rows.map((row) => {
    const post = row.last_post_at
      ? formatAgeSince(new Date(row.last_post_at).getTime(), now)
      : row.last_error
        ? `check failed: ${row.last_error}`
        : 'not checked yet';
    return `- @${row.username} — ${post}`;
  });

  await interaction.editReply({
    content: `**Monitored Instagram accounts (${rows.length})**\n${lines.join('\n')}`.slice(
      0,
      1900,
    ),
  });
}

async function handleCheckNow(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const count = await ctx.repos.instagramAccounts.countByGuild(guildId);
  if (count > 0) {
    await interaction.editReply({
      content: `Checking **${count}** Instagram account(s) via TikHub. This can take a few minutes…`,
    });
  }

  const service = new InstagramAccountCheckService(ctx);
  const result = await service.runForGuild(interaction.client, guildId);
  if (!result.ok) {
    await interaction.editReply({ content: result.message });
    return;
  }

  const { inactive, errors } = result.outcome;
  const reportableInactive = reportableInactiveRows(inactive);
  const reportableErrors = reportableCheckErrors(errors);
  const hiddenNotFound = suppressedNotFoundErrorCount(errors);
  const hiddenNoPosts = suppressedNoPostInactiveCount(inactive);
  const hiddenParts: string[] = [];
  if (hiddenNotFound > 0) hiddenParts.push(`${hiddenNotFound} not found`);
  if (hiddenNoPosts > 0) hiddenParts.push(`${hiddenNoPosts} no posts found`);
  const hiddenLine =
    hiddenParts.length > 0 ? ` Hidden from card: ${hiddenParts.join(', ')}.` : '';
  await interaction.editReply({
    content: `Posted the Instagram summary to the alert channel. Inactive: ${reportableInactive.length}, check errors: ${reportableErrors.length}.${hiddenLine}`,
  });
}