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
  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  }

  const rows = await ctx.sql<{ ok: number }[]>`SELECT 1 AS ok`;
  const dbOk = rows[0]?.ok === 1;
  const uptime = formatUptime(Date.now() - ctx.startedAt);

  const dbLine = dbOk ? 'Postgres: OK' : 'Postgres: unavailable';
  const hiveCreds = Boolean(
    ctx.env.HIVE_USERNAME?.trim() && ctx.env.HIVE_PASSWORD?.trim(),
  );
  const poller = ctx.poller;
  const hiveLine = !hiveCreds
    ? 'Hive poller: waiting for `HIVE_USERNAME` and `HIVE_PASSWORD`'
    : poller.lastSuccessAt
      ? `Hive poller: OK (${poller.itemCount} red item(s); last success ${new Date(poller.lastSuccessAt).toISOString()})`
      : poller.lastErrorMessage
        ? `Hive poller: error — ${poller.lastErrorMessage}`
        : 'Hive poller: starting…';

  const baselineMeta = await ctx.repos.monitoringBaseline.getMeta();
  const baselineLine = baselineMeta.seededAt
    ? `Monitoring baseline: seeded ${baselineMeta.seededAt.toISOString()} (${baselineMeta.fingerprintCount} fingerprint(s)); channel alerts only for new items after that.`
    : 'Monitoring baseline: not seeded yet (first successful Hive poll will snapshot open items without posting).';

  await interaction.editReply({
    content: [
      '**Bot status**',
      `- Process: pid ${process.pid} (run only one instance per token)`,
      `- Uptime: ${uptime}`,
      `- ${dbLine}`,
      `- Hive base URL: ${ctx.env.HIVE_BASE_URL}`,
      `- ${hiveLine}`,
      `- ${baselineLine}`,
    ].join('\n'),
  });
}
