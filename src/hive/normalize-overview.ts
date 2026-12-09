import { z } from 'zod';
import { phoneHubOverviewHouseSchema } from './schemas.js';

type OverviewHouse = z.infer<typeof phoneHubOverviewHouseSchema>;

function houseKeyFromRow(row: Record<string, unknown>): string | null {
  const candidates = [row.house, row.name, row.id, row.key, row.slug];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim().toLowerCase();
    if (typeof c === 'number' && Number.isFinite(c)) return String(c);
  }
  return null;
}

/** PhoneHub may return `houses` as a map or as an array of house rows. */
export function normalizeOverviewHouses(input: unknown): Record<string, OverviewHouse> {
  if (Array.isArray(input)) {
    const out: Record<string, OverviewHouse> = {};
    for (const entry of input) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      const key = houseKeyFromRow(row);
      if (!key) continue;
      const parsed = phoneHubOverviewHouseSchema.safeParse({
        enabled: row.enabled,
        online: row.online,
        phones: row.phones,
      });
      if (parsed.success) {
        out[key] = parsed.data;
      }
    }
    return out;
  }

  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const out: Record<string, OverviewHouse> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      const parsed = phoneHubOverviewHouseSchema.safeParse(value);
      if (parsed.success) {
        out[key.toLowerCase()] = parsed.data;
      }
    }
    return out;
  }

  return {};
}