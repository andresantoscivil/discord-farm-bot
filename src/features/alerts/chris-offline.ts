import type { Env } from '../../config/env.js';
import {
  type ChrisOfflinePhone,
  chrisOfflineFingerprint,
} from '../../hive/overview-policy.js';
import type { AttentionItem } from '../../hive/schemas.js';
import { G2_CHRIS_PEOPLE } from '../classify/rules.js';
import type { ClassificationResult } from '../classify/types.js';

export const CHRIS_OFFLINE_CLASSIFICATION: ClassificationResult = {
  alertGroup: 'g2_chris',
  category: 'connectivity',
  subcategory: 'phone_offline_digest',
  matchedRule: 'overview:offline_2h',
  initialPeople: G2_CHRIS_PEOPLE,
  reminder: null,
};

function formatOfflineDuration(durationMs: number): string {
  const totalMinutes = Math.floor(durationMs / 60_000);
  if (totalMinutes < 60) return `${totalMinutes} minute(s)`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} hour(s) ${minutes} minute(s)` : `${hours} hour(s)`;
}

export function buildChrisOfflineAttentionItem(
  phone: ChrisOfflinePhone,
  env: Pick<Env, 'HIVE_BASE_URL'>,
  nowMs: number = Date.now(),
): AttentionItem {
  const detailUrl = new URL('/auto', env.HIVE_BASE_URL).href;
  const duration = formatOfflineDuration(nowMs - phone.offlineSinceMs);

  return {
    fingerprint: chrisOfflineFingerprint(phone.phoneId),
    severity: 'error',
    errorType: 'chris_offline_phone',
    errorLabel: 'Phone offline',
    farmId: 'chris',
    farmName: 'Chris',
    house: 'chris',
    tag: phone.tag,
    phoneId: phone.phoneId,
    phoneName: phone.tag,
    kind: 'chris_offline_phone',
    message: `${phone.tag} has been offline for ${duration} (Hive Offline phones). Connection issues on this lane are only alerted once per phone after 2+ hours offline.`,
    detailUrl,
    firstSeenAt: new Date(phone.offlineSinceMs).toISOString(),
  };
}