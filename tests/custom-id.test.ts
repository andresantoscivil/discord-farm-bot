import { describe, expect, it } from 'vitest';
import { parseHiveCustomId } from '../src/interactions/customId.js';

describe('parseHiveCustomId', () => {
  it('parses namespace action and payload', () => {
    expect(parseHiveCustomId('hive:resolved:42')).toEqual({
      namespace: 'hive',
      action: 'resolved',
      payload: '42',
    });
  });

  it('allows colons in payload tail', () => {
    expect(parseHiveCustomId('hive:open:farm:serial:1')).toEqual({
      namespace: 'hive',
      action: 'open',
      payload: 'farm:serial:1',
    });
  });

  it('rejects invalid ids', () => {
    expect(parseHiveCustomId('other:resolved:1')).toBeNull();
    expect(parseHiveCustomId('hive')).toBeNull();
  });
});
