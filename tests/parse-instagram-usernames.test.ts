import { describe, expect, it } from 'vitest';
import {
  MAX_BULK_IMPORT,
  parseInstagramUsernameList,
} from '../src/features/accounts/parse-usernames.js';

describe('parseInstagramUsernameList', () => {
  it('splits lines, commas, and strips @', () => {
    const result = parseInstagramUsernameList('@Alpha\nbeta, gamma; @DELTA');
    expect(result.valid).toEqual(['alpha', 'beta', 'gamma', 'delta']);
    expect(result.invalid).toHaveLength(0);
  });

  it('dedupes and caps at MAX_BULK_IMPORT', () => {
    const many = Array.from({ length: MAX_BULK_IMPORT + 5 }, (_, i) => `user_${i}`).join('\n');
    const result = parseInstagramUsernameList(`${many}\nuser_extra`);
    expect(result.valid).toHaveLength(MAX_BULK_IMPORT);
    expect(result.overflowCount).toBe(6);
  });

  it('flags invalid handles', () => {
    const result = parseInstagramUsernameList('ok_user\nbad-user\n');
    expect(result.valid).toEqual(['ok_user']);
    expect(result.invalid).toEqual(['bad-user']);
  });
});