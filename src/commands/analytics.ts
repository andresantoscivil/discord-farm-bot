import { type ChatInputCommandInteraction, MessageFlags } from 'discord.js';
import type { AppContext } from '../app/context.js';
import type { IncidentAnalyticsRow } from '../db/repositories/incidents.js';

function formatDurationMs(ms: number): string {
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)}m`;
  return `${(ms / 3_600_000).toFixed(1)}h`;
}

function summarize(rows: IncidentAnalyticsRow[]): string {
  const total = rows.length;
  const cleared = rows.filter((r) => r.cleared_at).length;
  const ignored = rows.filter((r) => r.ignored_at).length;
  const open = total - cleared;

  const downtimeMs: number[] = [];
  for (const r of rows) {
    if (!r.cleared_at || !r.hive_created_at) continue;
    const end = new Date(r.cleared_at).getTime();
    const start = new Date(r.hive_created_at).getTime();
    if (end > start) downtimeMs.push(end - start);
  }
  const avgDowntime =
    downtimeMs.length > 0
      ? downtimeMs.reduce((a, b) => a + b, 0) / downtimeMs.length
      : null;

  const bySub = new Map<string, number>();
  for (const r of rows) {
    const key = r.subcategory ?? r.category ?? 'unknown';
    bySub.set(key, (bySub.get(key) ?? 0) + 1);
  }
  const topSub = [...bySub.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k, n]) => `- \`${k}\`: ${n}`)
    .join('\n');

  return [
    `**Incidents:** ${total} (open ${open}, cleared ${cleared}, ignored ${ignored})`,
    avgDowntime != null
      ? `**Avg downtime** (Hive created → cleared): ${formatDurationMs(avgDowntime)} (${downtimeMs.length} with data)`
      : '**Avg downtime:** _no cleared items with Hive timestamps_',
  topSub ? `**Top subcategories**\n${topSub}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function handleAnalyticsCommand(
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

  const days = interaction.options.getInteger('days') ?? 7;
  const filterUser = interaction.options.getUser('user');
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await ctx.repos.incidents.listForAnalytics(
    interaction.guildId,
    since,
    filterUser?.id,
  );

  const header = filterUser
    ? `**Farm analytics** (last ${days}d) for ${filterUser}`
    : `**Farm analytics** (last ${days}d)`;

  await interaction.editReply({
    content: [header, '', summarize(rows)].join('\n'),
  });
}