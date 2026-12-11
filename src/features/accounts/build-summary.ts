import {
  ContainerBuilder,
  MessageFlags,
  type MessageCreateOptions,
  TextDisplayBuilder,
} from 'discord.js';
import { formatAgeSince, isInactiveOver24h } from '../../tikhub/parse-post-times.js';

/** Discord Text Display content limit is 4000; stay below for safety. */
export const SUMMARY_TEXT_DISPLAY_MAX = 3900;
/** Max bullet lines per section before showing an overflow note. */
export const SUMMARY_MAX_LINES_PER_SECTION = 60;

export type AccountCheckLine =
  | { kind: 'inactive'; username: string; newestPostMs: number | null }
  | { kind: 'error'; username: string; error: string };

export type AccountCheckOutcome = {
  inactive: AccountCheckLine[];
  errors: AccountCheckLine[];
  activeCount: number;
};

/** TikHub "user not found" and similar — omitted from alert-channel card only. */
export function isSuppressedReportError(error: string): boolean {
  return /not found/i.test(error);
}

export type AccountCheckErrorLine = Extract<AccountCheckLine, { kind: 'error' }>;

export function reportableCheckErrors(
  errors: readonly AccountCheckLine[],
): AccountCheckErrorLine[] {
  return errors.filter(
    (row): row is AccountCheckErrorLine =>
      row.kind === 'error' && !isSuppressedReportError(row.error),
  );
}

export function suppressedNotFoundErrorCount(errors: readonly AccountCheckLine[]): number {
  return errors.filter(
    (row) => row.kind === 'error' && isSuppressedReportError(row.error),
  ).length;
}

export type AccountCheckInactiveLine = Extract<AccountCheckLine, { kind: 'inactive' }>;

/** Inactive rows with a real post time (omit "no posts found" / unparseable feed). */
export function reportableInactiveRows(
  inactive: readonly AccountCheckLine[],
): AccountCheckInactiveLine[] {
  return inactive.filter(
    (row): row is AccountCheckInactiveLine => row.kind === 'inactive' && row.newestPostMs !== null,
  );
}

export function suppressedNoPostInactiveCount(inactive: readonly AccountCheckLine[]): number {
  return inactive.filter((row) => row.kind === 'inactive' && row.newestPostMs === null).length;
}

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

function appendTruncatedSection(
  lines: string[],
  title: string,
  rowLines: string[],
  overflowNote: string,
): void {
  if (rowLines.length === 0) return;
  lines.push(title);
  const cap = SUMMARY_MAX_LINES_PER_SECTION;
  for (const line of rowLines.slice(0, cap)) {
    lines.push(line);
  }
  if (rowLines.length > cap) {
    lines.push(`_…and ${rowLines.length - cap} more ${overflowNote}_`);
  }
  lines.push('');
}

export function buildSummaryTextContent(
  outcome: AccountCheckOutcome,
  mentionLine: string,
  nowMs: number,
): string {
  const lines: string[] = ['## Instagram — no post in 24+ hours', mentionLine, ''];

  const reportableErrors = reportableCheckErrors(outcome.errors);
  const reportableInactive = reportableInactiveRows(outcome.inactive);

  if (reportableInactive.length === 0 && reportableErrors.length === 0) {
    lines.push('All monitored Instagram accounts posted within the last 24 hours.');
  } else {
    const inactiveLines = reportableInactive.map((row) => {
      const age = formatAgeSince(row.newestPostMs, nowMs);
      return `- @${row.username} — last post ${age}`;
    });
    appendTruncatedSection(
      lines,
      '**Inactive (24h+):**',
      inactiveLines,
      '(use `/farm-accounts list`)',
    );

    const errorLines = reportableErrors.map((row) => `- @${row.username} — ${row.error}`);
    appendTruncatedSection(lines, '**Could not check:**', errorLines, '(use `/farm-accounts list`)');
  }

  let text = lines.filter(Boolean).join('\n');
  if (text.length > SUMMARY_TEXT_DISPLAY_MAX) {
    text = `${text.slice(0, SUMMARY_TEXT_DISPLAY_MAX - 48)}\n…(summary truncated)`;
  }
  return text;
}

export function buildInstagramSummaryMessage(
  outcome: AccountCheckOutcome,
  mentionLine: string,
  nowMs: number,
): MessageCreateOptions {
  const text = buildSummaryTextContent(outcome, mentionLine, nowMs);

  const reportableInactive = reportableInactiveRows(outcome.inactive);
  const container = new ContainerBuilder()
    .setAccentColor(reportableInactive.length > 0 ? 0xee_9b_00 : 0x58_65_f2)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(text));

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}