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

  const row = ctx.db.prepare('SELECT 1 AS ok').get() as { ok: number };
  const dbOk = row?.ok === 1;
  const uptime = formatUptime(Date.now() - ctx.startedAt);

  await interaction.editReply({
    content: [
      '**Bot status**',
      `- Uptime: ${uptime}`,
      `- Database: ${dbOk ? 'OK' : 'unavailable'}`,
      `- Path: \`${ctx.env.DATABASE_PATH}\``,
      `- Hive base URL: ${ctx.env.HIVE_BASE_URL}`,
    ].join('\n'),
  });
}
