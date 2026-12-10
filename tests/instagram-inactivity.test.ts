import { describe, expect, it } from 'vitest';
import { classifyAccountResults } from '../src/features/accounts/build-summary.js';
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