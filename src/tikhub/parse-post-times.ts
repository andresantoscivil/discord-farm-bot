const MS_24H = 24 * 60 * 60_000;

/** Instagram did not exist before ~2010; reject garbage IDs parsed as dates. */
export const MIN_PLAUSIBLE_POST_MS = Date.parse('2010-01-01T00:00:00Z');

export function isPlausiblePostTimestampMs(ms: number, nowMs = Date.now()): boolean {
  if (!Number.isFinite(ms)) return false;
  const maxMs = nowMs + 7 * MS_24H;
  return ms >= MIN_PLAUSIBLE_POST_MS && ms <= maxMs;
}

function parseOneTimestamp(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value < 1e12 ? value * 1000 : value;
  }
  if (typeof value === 'string' && value.trim()) {
    const asNum = Number(value);
    if (Number.isFinite(asNum) && asNum > 0) {
      return asNum < 1e12 ? asNum * 1000 : asNum;
    }
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

const TIMESTAMP_KEYS = new Set([
  'taken_at',
  'taken_at_timestamp',
  'created_at',
  'created_time',
  'timestamp',
]);

/** Collect post timestamps from a TikHub JSON payload (shape varies). */
export function collectPostTimestampsMs(body: unknown, out: number[] = []): number[] {
  if (body === null || body === undefined) return out;
  if (Array.isArray(body)) {
    for (const item of body) collectPostTimestampsMs(item, out);
    return out;
  }
  if (typeof body !== 'object') return out;

  const rec = body as Record<string, unknown>;
  for (const [key, value] of Object.entries(rec)) {
    const lower = key.toLowerCase();
    if (
      TIMESTAMP_KEYS.has(lower) ||
      lower.endsWith('_at') ||
      lower.endsWith('_timestamp') ||
      lower === 'taken_at_timestamp'
    ) {
      const ms = parseOneTimestamp(value);
      if (ms !== null && isPlausiblePostTimestampMs(ms)) out.push(ms);
    }
    collectPostTimestampsMs(value, out);
  }
  return out;
}

export function newestPostTimestampMs(body: unknown, nowMs = Date.now()): number | null {
  const stamps = collectPostTimestampsMs(body).filter((ms) =>
    isPlausiblePostTimestampMs(ms, nowMs),
  );
  if (stamps.length === 0) return null;
  return Math.max(...stamps);
}

/** Safe Date for Postgres timestamptz from TikHub newest post ms. */
export function dateFromNewestPostMs(ms: number | null, nowMs = Date.now()): Date | null {
  if (ms === null || !isPlausiblePostTimestampMs(ms, nowMs)) return null;
  return new Date(ms);
}

export function isInactiveOver24h(newestPostMs: number | null, nowMs: number): boolean {
  if (newestPostMs === null) return true;
  return nowMs - newestPostMs > MS_24H;
}

export function formatAgeSince(ms: number | null, nowMs: number): string {
  if (ms === null) return 'no posts found';
  const totalMinutes = Math.max(0, Math.floor((nowMs - ms) / 60_000));
  if (totalMinutes < 60) return `${totalMinutes} minute(s) ago`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 48) {
    return minutes > 0 ? `${hours} hour(s) ${minutes} minute(s) ago` : `${hours} hour(s) ago`;
  }
  const days = Math.floor(hours / 24);
  return `${days} day(s) ago`;
}