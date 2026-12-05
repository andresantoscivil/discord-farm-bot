import type { AttentionItem, PhoneHubAttentionItem } from './schemas.js';

function farmFromHouse(house: string | null): { farmId: string; farmName: string } {
  const farmId = house?.trim() || 'unknown';
  const farmName =
    farmId === 'unknown' ? 'Unknown' : farmId.charAt(0).toUpperCase() + farmId.slice(1);
  return { farmId, farmName };
}

export function mapPhoneHubItem(
  raw: PhoneHubAttentionItem,
  baseUrl: string,
  list: 'red' | 'other',
): AttentionItem {
  const { farmId, farmName } = farmFromHouse(raw.house);
  const autoUrl = new URL('/auto', baseUrl).href;

  return {
    fingerprint: `attn:${raw.id}`,
    severity: 'error',
    errorType: raw.kind,
    errorLabel: raw.kind_label,
    farmId,
    farmName,
    house: raw.house ?? farmId,
    tag: raw.tag,
    hiveId: raw.id,
    kind: raw.kind,
    list,
    app: raw.app ?? undefined,
    phoneId: raw.phone_id ?? undefined,
    jobId: raw.job_id ?? undefined,
    phoneName: raw.tag ?? undefined,
    message: raw.message,
    detailUrl: autoUrl,
    firstSeenAt: raw.created_at,
    signals: {
      reason: raw.reason ?? undefined,
      cause: raw.cause ?? undefined,
      cause_text: raw.cause_text ?? undefined,
      step: raw.step ?? undefined,
      error: raw.error ?? undefined,
      last_action: raw.last_action ?? undefined,
      failed_twice: raw.failed_twice,
      story_share: raw.story_share,
    },
  };
}

/** Dedupe mapped items by fingerprint (red + other may overlap by id). */
export function mergeStillOpenItems(items: AttentionItem[]): AttentionItem[] {
  const byFp = new Map<string, AttentionItem>();
  for (const item of items) {
    byFp.set(item.fingerprint, item);
  }
  return [...byFp.values()];
}