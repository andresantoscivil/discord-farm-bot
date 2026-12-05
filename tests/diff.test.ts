import { describe, expect, it } from 'vitest';
import { diffAttention } from '../src/features/monitor/diff.js';
import type { AttentionItem } from '../src/hive/schemas.js';

const item = (fp: string): AttentionItem => ({
  fingerprint: fp,
  severity: 'error',
  errorType: 'offline',
  farmId: 'f1',
  farmName: 'Farm',
  message: 'x',
  detailUrl: 'https://example.com/a',
});

describe('diffAttention', () => {
  it('detects new and cleared fingerprints', () => {
    const d = diffAttention(['a', 'b'], [item('b'), item('c')]);
    expect(d.newFingerprints.sort()).toEqual(['c']);
    expect(d.clearedFingerprints.sort()).toEqual(['a']);
  });
});