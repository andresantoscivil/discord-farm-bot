import { describe, expect, it } from 'vitest';
import { normalizeOverviewHouses } from '../src/hive/normalize-overview.js';
import { phoneHubOverviewResponseSchema } from '../src/hive/schemas.js';

describe('normalizeOverviewHouses', () => {
  it('maps array houses by house field', () => {
    const normalized = normalizeOverviewHouses([
      {
        house: 'chris',
        online: true,
        phones: [{ id: 6, tag: 'CHRIS 006', state: { code: 'offline', since: '2026-12-09T10:00:00Z' } }],
      },
    ]);
    expect(normalized.chris?.phones).toHaveLength(1);
    expect(normalized.chris?.phones[0]?.id).toBe(6);
  });

  it('parses live-style overview response with houses array', () => {
    const parsed = phoneHubOverviewResponseSchema.parse({
      houses: normalizeOverviewHouses([
        {
          name: 'matt',
          enabled: true,
          online: true,
          phones: [],
        },
        {
          house: 'chris',
          enabled: true,
          online: true,
          phones: [{ id: '18', tag: 'CHRIS 003', state: { code: 'online' } }],
        },
      ]),
    });
    expect(parsed.houses.chris?.phones[0]?.id).toBe(18);
    expect(parsed.houses.matt?.phones).toEqual([]);
  });
});