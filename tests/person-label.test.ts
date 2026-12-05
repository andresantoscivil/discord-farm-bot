import { describe, expect, it } from 'vitest';
import { parsePersonLabel } from '../src/features/routing/person-label.js';

describe('parsePersonLabel', () => {
  it('trims and accepts display labels', () => {
    expect(parsePersonLabel('  New Helper  ')).toBe('New Helper');
  });

  it('rejects too short', () => {
    expect(parsePersonLabel('a')).toBeNull();
  });
});