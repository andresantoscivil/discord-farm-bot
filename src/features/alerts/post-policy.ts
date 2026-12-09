import { classifyAttention, shouldPostClassifiedAlert } from '../classify/classify.js';
import type { AttentionItem } from '../../hive/schemas.js';
import { CHRIS_OFFLINE_ALERT_PREFIX } from '../../hive/overview-policy.js';

/** Whether a new Discord alert card should be created for this Hive fingerprint. */
export function shouldCreateAlertCard(
  item: AttentionItem,
  redFingerprints: ReadonlySet<string>,
  baseline: ReadonlySet<string>,
): boolean {
  if (baseline.has(item.fingerprint)) return false;
  if (item.fingerprint.startsWith(CHRIS_OFFLINE_ALERT_PREFIX)) return false;
  const classification = classifyAttention(item);
  if (classification.alertGroup === 'g2_chris') return false;
  return shouldPostClassifiedAlert(item, redFingerprints);
}