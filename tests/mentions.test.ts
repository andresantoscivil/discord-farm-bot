import { describe, expect, it } from 'vitest';
import { resolveAlertMentions } from '../src/features/routing/mentions.js';
import type { AttentionItem } from '../src/hive/schemas.js';

const baseItem: AttentionItem = {
  fingerprint: 'fp',
  severity: 'error',
  errorType: 'offline',
  kind: 'proxy_down',
  farmId: 'farm-a',
  farmName: 'A',
  message: 'down',
  detailUrl: 'https://example.com/x',
  list: 'red',
  signals: {},
};

describe('resolveAlertMentions', () => {
  it('mentions users registered for the alert group', () => {
    const m = resolveAlertMentions(baseItem, ['111', '222'], [], undefined);
    expect(m.userIds.sort()).toEqual(['111', '222']);
  });

  it('uses fallback role when no people or rules', () => {
    const m = resolveAlertMentions(baseItem, [], [], {
      guild_id: 'g',
      alert_channel_id: 'c',
      fallback_role_id: '999',
      admin_role_id: null,
      updated_at: new Date(),
    });
    expect(m.roleIds).toEqual(['999']);
  });
});