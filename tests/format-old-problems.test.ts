import { describe, expect, it } from 'vitest';
import { formatOldProblemsReply } from '../src/commands/format-old-problems.js';
import type { AttentionItem } from '../src/hive/schemas.js';

const sample: AttentionItem = {
  fingerprint: 'attn:840',
  severity: 'error',
  errorType: 'run_failed',
  errorLabel: 'Failed run',
  farmId: 'matt',
  farmName: 'Matt',
  phoneName: 'MATT 045',
  message: 'Example failure message',
  detailUrl: 'https://phones.hivemarketingspace.com/auto',
};

describe('formatOldProblemsReply', () => {
  it('includes id, tag, and label', () => {
    const text = formatOldProblemsReply([sample], 'https://example.com/auto');
    expect(text).toContain('#840');
    expect(text).toContain('MATT 045');
    expect(text).toContain('Failed run');
    expect(text).toContain('after the bot baseline');
    expect(text).toContain('farm-repost-alert');
  });
});