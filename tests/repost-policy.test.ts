import { describe, expect, it } from 'vitest';
import type { AlertRow } from '../src/db/repositories/alerts.js';
import { canRepostAfterOperatorResolve } from '../src/features/alerts/repost-policy.js';

function row(partial: Partial<AlertRow>): AlertRow {
  return {
    id: 1,
    fingerprint: 'fp',
    status: 'resolved',
    guild_id: 'g',
    channel_id: 'c',
    message_id: 'm',
    detail_url: null,
    title: null,
    hive_json: '{}',
    silenced_until: null,
    resolved_by: 'u',
    resolved_at: '2026-01-01T12:00:00.000Z',
    hive_cleared_at: null,
    previous_alert_id: null,
    alert_group: null,
    category: null,
    subcategory: null,
    matched_rule: null,
    reminder_count: 0,
    reminder_interval_ms: null,
    next_reminder_at: null,
    ignored_at: null,
    mentioned_user_ids: [],
    created_at: new Date(),
    updated_at: new Date(),
    ...partial,
  };
}

describe('canRepostAfterOperatorResolve', () => {
  it('blocks repost while resolved without hive clear after resolve', () => {
    expect(canRepostAfterOperatorResolve(row({ hive_cleared_at: null }))).toBe(false);
  });

  it('blocks when hive cleared before operator resolve', () => {
    expect(
      canRepostAfterOperatorResolve(
        row({
          resolved_at: '2026-01-02T12:00:00.000Z',
          hive_cleared_at: '2026-01-01T12:00:00.000Z',
        }),
      ),
    ).toBe(false);
  });

  it('allows repost after hive cleared post-resolve', () => {
    expect(
      canRepostAfterOperatorResolve(
        row({
          resolved_at: '2026-01-01T12:00:00.000Z',
          hive_cleared_at: '2026-01-02T12:00:00.000Z',
        }),
      ),
    ).toBe(true);
  });

  it('allows first post for open status', () => {
    expect(canRepostAfterOperatorResolve(row({ status: 'open', resolved_at: null }))).toBe(true);
  });
});