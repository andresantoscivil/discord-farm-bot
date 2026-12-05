import { shouldPostClassifiedAlert } from '../classify/classify.js';
import type { AttentionItem } from '../../hive/schemas.js';
import { shouldAutoPostFingerprint } from './baseline-policy.js';

/** Whether a new Discord alert card should be created for this Hive fingerprint. */
export function shouldCreateAlertCard(
  item: AttentionItem,
  redFingerprints: ReadonlySet<string>,
  baseline: ReadonlySet<string>,
): boolean {
  if (baseline.has(item.fingerprint)) return false;
  return shouldPostClassifiedAlert(item, redFingerprints);
}