import { normalizeInstagramUsername } from '../../db/repositories/instagram-accounts.js';

/** Max usernames processed from one modal paste. */
export const MAX_BULK_IMPORT = 100;

/** Instagram handle after normalization (letters, digits, dot, underscore). */
const INSTAGRAM_HANDLE = /^[a-z0-9._]{1,30}$/;

export type ParsedUsernameList = {
  /** Unique valid handles in paste order, capped at {@link MAX_BULK_IMPORT}. */
  valid: string[];
  /** Raw tokens that were non-empty but invalid. */
  invalid: string[];
  /** Valid handles skipped because they exceeded {@link MAX_BULK_IMPORT}. */
  overflowCount: number;
};

export function parseInstagramUsernameList(raw: string): ParsedUsernameList {
  const tokens = raw
    .split(/[\r\n,;]+/)
    .flatMap((line) => line.split(/\s+/))
    .map((t) => t.trim())
    .filter(Boolean);

  const valid: string[] = [];
  const seen = new Set<string>();
  const invalid: string[] = [];
  let overflowCount = 0;

  for (const token of tokens) {
    const normalized = normalizeInstagramUsername(token);
    if (!normalized) continue;
    if (!INSTAGRAM_HANDLE.test(normalized)) {
      invalid.push(token);
      continue;
    }
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    if (valid.length >= MAX_BULK_IMPORT) {
      overflowCount += 1;
      continue;
    }
    valid.push(normalized);
  }

  return { valid, invalid, overflowCount };
}