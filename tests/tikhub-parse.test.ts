import { describe, expect, it } from 'vitest';
import {
  collectPostTimestampsMs,
  formatAgeSince,
  isInactiveOver24h,
  newestPostTimestampMs,
} from '../src/tikhub/parse-post-times.js';

describe('TikHub post time parsing', () => {
  it('picks the newest timestamp across posts (pinned old post first)', () => {
    const body = {
      data: {
        items: [
          { taken_at: '2026-12-01T10:00:00Z' },
          { taken_at: 1_732_761_600 },
        ],
      },
    };
    const newest = newestPostTimestampMs(body);
    expect(newest).toBe(Date.parse('2026-12-01T10:00:00Z'));
    expect(collectPostTimestampsMs(body).length).toBe(2);
  });

  it('marks inactive when newest post is older than 24h', () => {
    const now = Date.parse('2026-12-09T15:00:00Z');
    const old = now - 25 * 60 * 60_000;
    expect(isInactiveOver24h(old, now)).toBe(true);
    expect(isInactiveOver24h(null, now)).toBe(true);
    expect(isInactiveOver24h(now - 60_000, now)).toBe(false);
  });

  it('ignores bogus far-future timestamps from nested metadata fields', () => {
    const body = {
      data: {
        user: { created_at: 9_999_999_999_999_999 },
        items: [{ taken_at: 1_732_761_600 }],
      },
    };
    const now = Date.parse('2026-12-09T15:00:00Z');
    expect(newestPostTimestampMs(body, now)).toBe(1_732_761_600_000);
  });

  it('formats age in English', () => {
    const now = Date.parse('2026-12-09T15:00:00Z');
    expect(formatAgeSince(now - 30 * 60_000, now)).toBe('30 minute(s) ago');
  });
});