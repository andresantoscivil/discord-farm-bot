import {
  ContainerBuilder,
  MessageFlags,
  type MessageCreateOptions,
  TextDisplayBuilder,
} from 'discord.js';
import { formatAgeSince, isInactiveOver24h } from '../../tikhub/parse-post-times.js';

export type AccountCheckLine =
  | { kind: 'inactive'; username: string; newestPostMs: number | null }
  | { kind: 'error'; username: string; error: string };

export type AccountCheckOutcome = {
  inactive: AccountCheckLine[];
  errors: AccountCheckLine[];
  activeCount: number;
};

export function classifyAccountResults(
  accounts: readonly { username: string }[],
  results: readonly (
    | { username: string; ok: true; newestPostMs: number | null }
    | { username: string; ok: false; error: string }
  )[],
  nowMs: number,
): AccountCheckOutcome {
  const inactive: AccountCheckLine[] = [];
  const errors: AccountCheckLine[] = [];
  let activeCount = 0;

  for (const result of results) {
    if (!result.ok) {
      errors.push({ kind: 'error', username: result.username, error: result.error });
      continue;
    }
    if (isInactiveOver24h(result.newestPostMs, nowMs)) {
      inactive.push({
        kind: 'inactive',
        username: result.username,
        newestPostMs: result.newestPostMs,
      });
    } else {
      activeCount += 1;
    }
  }

  if (accounts.length === 0) {
    return { inactive, errors, activeCount: 0 };
  }

  return { inactive, errors, activeCount };
}

export function buildInstagramSummaryMessage(
  outcome: AccountCheckOutcome,
  mentionLine: string,
  nowMs: number,
): MessageCreateOptions {
  const lines: string[] = ['## Instagram — no post in 24+ hours', mentionLine, ''];

  if (outcome.inactive.length === 0 && outcome.errors.length === 0) {
    lines.push('All monitored Instagram accounts posted within the last 24 hours.');
  } else {
    if (outcome.inactive.length > 0) {
      lines.push('**Inactive (24h+):**');
      for (const row of outcome.inactive) {
        if (row.kind !== 'inactive') continue;
        const age = formatAgeSince(row.newestPostMs, nowMs);
        lines.push(`- @${row.username} — last post ${age}`);
      }
      lines.push('');
    }
    if (outcome.errors.length > 0) {
      lines.push('**Could not check:**');
      for (const row of outcome.errors) {
        if (row.kind !== 'error') continue;
        lines.push(`- @${row.username} — ${row.error}`);
      }
    }
  }

  const container = new ContainerBuilder()
    .setAccentColor(outcome.inactive.length > 0 ? 0xee_9b_00 : 0x58_65_f2)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.filter(Boolean).join('\n')));

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}