import type { PhoneHubOverviewResponse } from './schemas.js';

export const CHRIS_OFFLINE_ALERT_PREFIX = 'chris-offline:';
export const CHRIS_OFFLINE_THRESHOLD_MS = 2 * 60 * 60_000;

export type ChrisOfflinePhone = {
  phoneId: number;
  tag: string;
  offlineSinceMs: number;
};

type PhoneState = Record<string, unknown>;

function parseIsoMs(value: unknown): number | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function parseDurationSeconds(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return value;
}

/** Offline start time from overview phone `state`, or null if unknown. */
export function parseOfflineSinceMs(state: PhoneState | null | undefined, nowMs: number): number | null {
  if (!state) return null;

  for (const key of ['since', 'offline_since', 'changed_at', 'at'] as const) {
    const ms = parseIsoMs(state[key]);
    if (ms !== null) return ms;
  }

  for (const key of ['offline_seconds', 'for_seconds'] as const) {
    const seconds = parseDurationSeconds(state[key]);
    if (seconds !== null) return nowMs - seconds * 1000;
  }

  return null;
}

function isChrisPhone(houseKey: string, tag: string | null | undefined, phoneHouse: string | null | undefined): boolean {
  if (houseKey.toLowerCase() === 'chris') return true;
  if (phoneHouse?.toLowerCase() === 'chris') return true;
  const t = (tag ?? '').toUpperCase();
  return t.includes('CHRIS');
}

/**
 * Phones on house chris that overview reports offline for at least `thresholdMs`.
 * Skips houses whose PC is not reporting (`online: false`).
 */
const warnedMissingDurationPhoneIds = new Set<number>();

export function chrisPhonesOfflineAtLeast(
  overview: PhoneHubOverviewResponse,
  nowMs: number,
  thresholdMs: number = CHRIS_OFFLINE_THRESHOLD_MS,
  logMissingDuration?: (payload: { phoneId: number; tag: string; stateKeys: string[] }) => void,
): ChrisOfflinePhone[] {
  const out: ChrisOfflinePhone[] = [];

  for (const [houseKey, house] of Object.entries(overview.houses)) {
    if (house.enabled === false) continue;
    if (house.online === false) continue;

    for (const phone of house.phones) {
      const code = phone.state?.code;
      if (code !== 'offline') continue;

      const tag = phone.tag?.trim() || `CHRIS ${phone.id}`;
      if (!isChrisPhone(houseKey, tag, phone.house)) continue;

      const offlineSinceMs = parseOfflineSinceMs(phone.state ?? undefined, nowMs);
      if (offlineSinceMs === null) {
        if (logMissingDuration && !warnedMissingDurationPhoneIds.has(phone.id)) {
          warnedMissingDurationPhoneIds.add(phone.id);
          logMissingDuration({
            phoneId: phone.id,
            tag,
            stateKeys: Object.keys(phone.state ?? {}),
          });
        }
        continue;
      }
      if (nowMs - offlineSinceMs < thresholdMs) continue;

      out.push({ phoneId: phone.id, tag, offlineSinceMs });
    }
  }

  return out;
}

export function chrisOfflineFingerprint(phoneId: number): string {
  return `${CHRIS_OFFLINE_ALERT_PREFIX}${phoneId}`;
}