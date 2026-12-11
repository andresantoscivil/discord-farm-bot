import { describe, expect, it } from 'vitest';
import {
  buildSummaryTextContent,
  classifyAccountResults,
  SUMMARY_TEXT_DISPLAY_MAX,
} from '../src/features/accounts/build-summary.js';
import { getZonedClock, isPastScheduledTime, parseCheckTimeMinutes } from '../src/features/accounts/timezone.js';

describe('Instagram inactivity summary', () => {
  const now = Date.parse('2026-12-09T15:00:00Z');

  it('classifies inactive, active, and error rows', () => {
    const outcome = classifyAccountResults(
      [{ username: 'a' }, { username: 'b' }, { username: 'c' }],
      [
        { username: 'a', ok: true, newestPostMs: now - 30 * 60_000 },
        { username: 'b', ok: true, newestPostMs: now - 30 * 60 * 60_000 },
        { username: 'c', ok: false, error: 'not found' },
      ],
      now,
    );
    expect(outcome.activeCount).toBe(1);
    expect(outcome.inactive).toHaveLength(1);
    expect(outcome.errors).toHaveLength(1);
  });

  it('omits not-found errors from the alert-channel summary text', () => {
    const outcome = classifyAccountResults(
      [{ username: 'ghost' }, { username: 'bad' }],
      [
        { username: 'ghost', ok: false, error: 'Instagram user not found' },
        { username: 'bad', ok: false, error: 'TikHub request timed out' },
      ],
      now,
    );
    const text = buildSummaryTextContent(outcome, '_mentions_', now);
    expect(text).not.toContain('ghost');
    expect(text).not.toContain('not found');
    expect(text).toContain('bad');
    expect(text).toContain('timed out');
  });

  it('omits inactive rows with no parseable post time from the summary', () => {
    const outcome = classifyAccountResults(
      [{ username: 'empty' }, { username: 'old' }],
      [
        { username: 'empty', ok: true, newestPostMs: null },
        { username: 'old', ok: true, newestPostMs: now - 48 * 60 * 60_000 },
      ],
      now,
    );
    const text = buildSummaryTextContent(outcome, '_mentions_', now);
    expect(text).not.toContain('empty');
    expect(text).toContain('old');
    expect(text).toContain('day(s) ago');
  });

  it('shows all-ok line when only not-found errors exist', () => {
    const outcome = classifyAccountResults(
      [{ username: 'ghost' }],
      [{ username: 'ghost', ok: false, error: 'Instagram user not found' }],
      now,
    );
    const text = buildSummaryTextContent(outcome, '_mentions_', now);
    expect(text).toContain('All monitored Instagram accounts posted');
    expect(text).not.toContain('Could not check');
  });

  it('keeps summary text under Discord Text Display limit with many rows', () => {
    const accounts = Array.from({ length: 120 }, (_, i) => ({ username: `creator_${i}` }));
    const results = accounts.map((a) => ({
      username: a.username,
      ok: true as const,
      newestPostMs: now - 48 * 60 * 60_000,
    }));
    const outcome = classifyAccountResults(accounts, results, now);
    const text = buildSummaryTextContent(outcome, '<@1>', now);
    expect(text.length).toBeLessThanOrEqual(SUMMARY_TEXT_DISPLAY_MAX);
    expect(text).toContain('…and 60 more');
  });
});

describe('daily schedule timezone helpers', () => {
  it('parses ACCOUNT_CHECK_TIME', () => {
    expect(parseCheckTimeMinutes('09:00')).toBe(540);
  });

  it('detects when local clock passed scheduled time', () => {
    expect(isPastScheduledTime({ dateKey: '2026-12-09', hour: 10, minute: 0 }, '09:00')).toBe(
      true,
    );
    expect(isPastScheduledTime({ dateKey: '2026-12-09', hour: 8, minute: 59 }, '09:00')).toBe(
      false,
    );
  });

  it('formats a date key from IANA timezone', () => {
    const clock = getZonedClock(new Date('2026-12-09T12:00:00Z'), 'America/Sao_Paulo');
    expect(clock.dateKey).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});