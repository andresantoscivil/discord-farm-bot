import { describe, expect, it } from 'vitest';
import {
  chrisPhonesOfflineAtLeast,
  CHRIS_OFFLINE_THRESHOLD_MS,
  parseOfflineSinceMs,
} from '../src/hive/overview-policy.js';

describe('parseOfflineSinceMs', () => {
  const now = Date.parse('2026-12-09T15:00:00Z');

  it('reads ISO since field', () => {
    const ms = parseOfflineSinceMs({ since: '2026-12-09T12:00:00Z' }, now);
    expect(ms).toBe(Date.parse('2026-12-09T12:00:00Z'));
  });

  it('reads offline_seconds', () => {
    const ms = parseOfflineSinceMs({ offline_seconds: 7200 }, now);
    expect(ms).toBe(now - 7200 * 1000);
  });
});

describe('chrisPhonesOfflineAtLeast', () => {
  const now = Date.parse('2026-12-09T15:00:00Z');

  it('includes Chris phone offline at least 2 hours', () => {
    const phones = chrisPhonesOfflineAtLeast(
      {
        houses: {
          chris: {
            enabled: true,
            online: true,
            phones: [
              {
                id: 6,
                tag: 'CHRIS 006',
                house: 'chris',
                state: { code: 'offline', since: '2026-12-09T12:00:00Z' },
              },
            ],
          },
        },
      },
      now,
      CHRIS_OFFLINE_THRESHOLD_MS,
    );
    expect(phones).toEqual([
      {
        phoneId: 6,
        tag: 'CHRIS 006',
        offlineSinceMs: Date.parse('2026-12-09T12:00:00Z'),
      },
    ]);
  });

  it('skips Chris phone offline under 2 hours', () => {
    const phones = chrisPhonesOfflineAtLeast(
      {
        houses: {
          chris: {
            online: true,
            phones: [
              {
                id: 6,
                tag: 'CHRIS 006',
                state: { code: 'offline', since: '2026-12-09T14:30:00Z' },
              },
            ],
          },
        },
      },
      now,
    );
    expect(phones).toHaveLength(0);
  });

  it('skips when house PC is not reporting', () => {
    const phones = chrisPhonesOfflineAtLeast(
      {
        houses: {
          chris: {
            online: false,
            phones: [
              {
                id: 6,
                tag: 'CHRIS 006',
                state: { code: 'offline', since: '2026-12-09T12:00:00Z' },
              },
            ],
          },
        },
      },
      now,
    );
    expect(phones).toHaveLength(0);
  });

  it('does not include Matt lane phones', () => {
    const phones = chrisPhonesOfflineAtLeast(
      {
        houses: {
          matt: {
            online: true,
            phones: [
              {
                id: 32,
                tag: 'MATT 032',
                house: 'matt',
                state: { code: 'offline', since: '2026-12-09T12:00:00Z' },
              },
            ],
          },
        },
      },
      now,
    );
    expect(phones).toHaveLength(0);
  });
});