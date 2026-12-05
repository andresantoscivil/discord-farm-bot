import type { AttentionItem } from '../hive/schemas.js';

const MESSAGE_MAX = 120;

function truncate(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

/** Format red attention rows for `/farm-oldproblems` (newest first). */
export function formatOldProblemsReply(
  items: AttentionItem[],
  hiveAutoUrl: string,
): string {
  if (items.length === 0) {
    return [
      '**Open red items (live)**',
      '_No red items on the Needs attention tab right now._',
      '',
      `Open in Hive: ${hiveAutoUrl}`,
      '_Automatic channel alerts only include items that appeared after the bot baseline._',
      '_Test mentions: `/farm-repost-alert attention_id:<id>`_',
    ].join('\n');
  }

  const lines = items.map((item) => {
    const id = item.fingerprint.startsWith('attn:') ? item.fingerprint.slice(5) : item.fingerprint;
    const tag = item.phoneName ?? '—';
    const label = item.errorLabel ?? item.errorType;
    const msg = truncate(item.message, MESSAGE_MAX);
    return `• **#${id}** ${tag} · ${label}\n  ${msg}`;
  });

  return [
    `**Open red items (live)** — showing ${items.length}`,
    ...lines,
    '',
    `Open in Hive: ${hiveAutoUrl}`,
    '_Automatic channel alerts only include items that appeared after the bot baseline._',
    '_Test mentions: `/farm-repost-alert attention_id:<id>`_',
  ].join('\n');
}