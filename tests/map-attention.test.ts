import { describe, expect, it } from 'vitest';
import { mapPhoneHubItem, mergeStillOpenItems } from '../src/hive/map-attention.js';

describe('mapPhoneHubItem', () => {
  it('maps hive fields to bot attention item', () => {
    const item = mapPhoneHubItem(
      {
        id: 693,
        kind: 'run_failed',
        kind_label: 'Failed run',
        house: 'chris',
        tag: 'CHRIS 003',
        message: 'Failed run message',
        created_at: '2026-12-03T20:11:54Z',
      },
      'https://phones.hivemarketingspace.com',
      'red',
    );
    expect(item.fingerprint).toBe('attn:693');
    expect(item.errorType).toBe('run_failed');
    expect(item.errorLabel).toBe('Failed run');
    expect(item.farmId).toBe('chris');
    expect(item.severity).toBe('error');
    expect(item.detailUrl).toBe('https://phones.hivemarketingspace.com/auto');
  });

  it('mergeStillOpenItems keeps other-only fingerprints for diff', () => {
    const red = mapPhoneHubItem(
      {
        id: 1,
        kind: 'no_internet',
        kind_label: 'No internet',
        house: 'matt',
        tag: 'MATT 1',
        message: 'red',
        created_at: '2026-12-03T20:00:00Z',
      },
      'https://phones.hivemarketingspace.com',
      'red',
    );
    const other = mapPhoneHubItem(
      {
        id: 2,
        kind: 'held_task',
        kind_label: 'Task needs you',
        house: 'boxes',
        tag: null,
        message: 'other',
        created_at: '2026-12-03T19:00:00Z',
      },
      'https://phones.hivemarketingspace.com',
      'other',
    );
    const merged = mergeStillOpenItems([red, other]);
    expect(merged.map((i) => i.fingerprint).sort()).toEqual(['attn:1', 'attn:2']);
  });
});

describe('diff with still-open other items', () => {
  it('does not treat other-only item as cleared', async () => {
    const { diffAttention } = await import('../src/features/monitor/diff.js');
    const red = mapPhoneHubItem(
      {
        id: 10,
        kind: 'proxy_down',
        kind_label: 'Proxy not working',
        house: 'chris',
        tag: 'CHRIS 010',
        message: 'proxy',
        created_at: '2026-12-03T21:00:00Z',
      },
      'https://phones.hivemarketingspace.com',
      'red',
    );
    const otherOnly = mapPhoneHubItem(
      {
        id: 10,
        kind: 'proxy_down',
        kind_label: 'Proxy not working',
        house: 'chris',
        tag: 'CHRIS 010',
        message: 'proxy moved to other',
        created_at: '2026-12-03T21:00:00Z',
      },
      'https://phones.hivemarketingspace.com',
      'other',
    );
    const d = diffAttention(['attn:10'], [otherOnly]);
    expect(d.clearedFingerprints).toEqual([]);
    expect(d.newFingerprints).toEqual([]);
    expect(d.activeByFingerprint.get('attn:10')?.message).toBe(otherOnly.message);

    const clearedWhenGone = diffAttention(['attn:10'], []);
    expect(clearedWhenGone.clearedFingerprints).toEqual(['attn:10']);

    const redOnlyNew = diffAttention([], [red]);
    expect(redOnlyNew.newFingerprints).toEqual(['attn:10']);
  });
});