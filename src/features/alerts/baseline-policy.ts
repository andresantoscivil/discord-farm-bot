/** True when a red Hive item should become a new channel alert (not part of connect baseline). */
export function shouldAutoPostFingerprint(
  fingerprint: string,
  redFingerprints: ReadonlySet<string>,
  baseline: ReadonlySet<string>,
): boolean {
  return redFingerprints.has(fingerprint) && !baseline.has(fingerprint);
}