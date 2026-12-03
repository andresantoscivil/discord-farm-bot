import { type ChatInputCommandInteraction, MessageFlags } from 'discord.js';
import type { AppContext } from '../app/context.js';

function formatUptime(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}h ${m}m ${s}s`;
}

export async function handleStatusCommand(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const rows = await ctx.sql<{ ok: number }[]>`SELECT 1 AS ok`;
  const dbOk = rows[0]?.ok === 1;
  const uptime = formatUptime(Date.now() - ctx.startedAt);

  const dbLine = dbOk ? 'Postgres: OK' : 'Postgres: unavailable';

  await interaction.editReply({
    content: [
      '**Bot status**',
      `- Uptime: ${uptime}`,
      `- ${dbLine}`,
      `- Hive base URL: ${ctx.env.HIVE_BASE_URL}`,
    ].join('\n'),
  });
}
