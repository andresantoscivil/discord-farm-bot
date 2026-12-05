import { describe, expect, it } from 'vitest';
import { shouldAutoPostFingerprint } from '../src/features/alerts/baseline-policy.js';

describe('shouldAutoPostFingerprint', () => {
  const red = new Set(['attn:1', 'attn:2']);
  const baseline = new Set(['attn:1']);

  it('blocks baseline red items', () => {
    expect(shouldAutoPostFingerprint('attn:1', red, baseline)).toBe(false);
  });

  it('allows new red items not in baseline', () => {
    expect(shouldAutoPostFingerprint('attn:2', red, baseline)).toBe(true);
  });

  it('blocks other-only fingerprints', () => {
    expect(shouldAutoPostFingerprint('attn:99', new Set(), baseline)).toBe(false);
  });
});