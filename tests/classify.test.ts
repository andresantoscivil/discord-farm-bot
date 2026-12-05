import { describe, expect, it } from 'vitest';
import { classifyAttention, reminderPeopleFor } from '../src/features/classify/classify.js';
import type { AttentionItem } from '../src/hive/schemas.js';

function item(
  overrides: Partial<AttentionItem> & { kind: string },
): AttentionItem {
  const { kind, ...rest } = overrides;
  return {
    fingerprint: 'attn:1',
    severity: 'error',
    errorType: kind,
    kind,
    farmId: 'chris',
    farmName: 'Chris',
    house: 'chris',
    phoneName: overrides.phoneName ?? 'CHRIS 003',
    message: overrides.message ?? 'Failed',
    detailUrl: 'https://example.com/auto',
    hiveId: 1,
    list: 'red',
    signals: {},
    ...rest,
  };
}

describe('classifyAttention', () => {
  it('classifies doc example 693 as G2 chris (phone_offline)', () => {
    const r = classifyAttention(
      item({
        kind: 'run_failed',
        phoneName: 'CHRIS 003',
        message:
          'Failed: the phone disconnected from the PC (USB) during "Scrolling down slowly ..."',
        signals: {
          cause: 'phone_offline',
          error: 'Lost the connection to the phone: Remote end closed connection without response',
          step: 'Scrolling down slowly to Account type and tools',
        },
      }),
    );
    expect(r.alertGroup).toBe('g2_chris');
    expect(r.category).toBe('connectivity');
    expect(r.initialPeople).toEqual(['andresantos', 'chris']);
  });

  it('G1 posting without connectivity', () => {
    const r = classifyAttention(item({ kind: 'run_failed', message: 'App crashed' }));
    expect(r.alertGroup).toBe('g1_posting');
    expect(r.initialPeople).toEqual(['venomvb', 'ladynanita']);
    expect(r.reminder?.intervalMs).toBe(30 * 60_000);
  });

  it('G3 account for real-person integrity prompt', () => {
    const r = classifyAttention(
      item({
        kind: 'run_failed',
        message: 'Is asking this account to confirm it\'s a real person at Home tab',
      }),
    );
    expect(r.alertGroup).toBe('g3_account');
    expect(r.category).toBe('account');
    expect(r.subcategory).toBe('integrity_check');
    expect(r.reminder).toBeNull();
  });

  it('G3 account beats connectivity', () => {
    const r = classifyAttention(
      item({
        kind: 'run_failed',
        message: 'account locked or suspended at Going to the Home tab',
        signals: { cause: 'phone_offline' },
      }),
    );
    expect(r.alertGroup).toBe('g3_account');
    expect(r.reminder).toBeNull();
  });

  it('G2 matt via tag', () => {
    const r = classifyAttention(
      item({
        kind: 'run_failed',
        phoneName: 'MATT 045',
        message: 'adb trouble while sending',
      }),
    );
    expect(r.alertGroup).toBe('g2_matt');
  });

  it('G2 boxes for non-matt/chris tag', () => {
    const r = classifyAttention(
      item({
        kind: 'no_internet',
        phoneName: 'BOX 001',
        house: 'boxes',
      }),
    );
    expect(r.alertGroup).toBe('g2_boxes');
    expect(r.initialPeople).toEqual(['amanda', 'iadonis']);
  });

  it('G5 media_failed', () => {
    const r = classifyAttention(item({ kind: 'media_failed', list: 'other' }));
    expect(r.alertGroup).toBe('g5_media');
  });

  it('G1 reminder 3 adds andresantos only on third', () => {
    const r = classifyAttention(item({ kind: 'unknown_post' }));
    expect(reminderPeopleFor(r, 1)).toEqual(['venomvb', 'ladynanita']);
    expect(reminderPeopleFor(r, 3)).toContain('andresantos');
    expect(reminderPeopleFor(r, 1)).not.toContain('andresantos');
  });
});