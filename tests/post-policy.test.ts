import { describe, expect, it } from 'vitest';
import { shouldCreateAlertCard } from '../src/features/alerts/post-policy.js';
import type { AttentionItem } from '../src/hive/schemas.js';

const base = (partial: Partial<AttentionItem>): AttentionItem => ({
  fingerprint: 'attn:9',
  severity: 'error',
  errorType: 'media_failed',
  kind: 'media_failed',
  farmId: 'x',
  farmName: 'X',
  message: 'm',
  detailUrl: 'https://example.com/auto',
  list: 'other',
  signals: {},
  ...partial,
});

describe('shouldCreateAlertCard', () => {
  it('posts typing_pasted on other list when not baseline', () => {
    const item = base({ kind: 'typing_pasted', errorType: 'typing_pasted' });
    expect(shouldCreateAlertCard(item, new Set(), new Set())).toBe(true);
  });

  it('skips baseline fingerprints', () => {
    const item = base({ list: 'red' });
    expect(shouldCreateAlertCard(item, new Set(['attn:9']), new Set(['attn:9']))).toBe(false);
  });

  it('skips g2_chris connectivity attention items', () => {
    const item = base({
      fingerprint: 'attn:100',
      list: 'red',
      kind: 'no_internet',
      errorType: 'no_internet',
      house: 'chris',
      tag: 'CHRIS 006',
      farmId: 'chris',
      farmName: 'Chris',
      signals: { cause: 'no_internet' },
    });
    expect(shouldCreateAlertCard(item, new Set(['attn:100']), new Set())).toBe(false);
  });
});