import type { AlertRow } from '../../db/repositories/alerts.js';

/** Repost a resolved alert only after Hive dropped the fingerprint and it appeared again. */
export function canRepostAfterOperatorResolve(alert: AlertRow): boolean {
  if (alert.status !== 'resolved') return true;
  if (!alert.resolved_at || !alert.hive_cleared_at) return false;
  return new Date(alert.hive_cleared_at) > new Date(alert.resolved_at);
}