import type { AttentionItem } from '../../hive/schemas.js';

export type AttentionDiff = {
  activeByFingerprint: Map<string, AttentionItem>;
  newFingerprints: string[];
  clearedFingerprints: string[];
};

/** Compare Hive attention items with open alert fingerprints in the database. */
export function diffAttention(
  openFingerprints: Iterable<string>,
  items: AttentionItem[],
): AttentionDiff {
  const activeByFingerprint = new Map(items.map((item) => [item.fingerprint, item]));
  const openSet = new Set(openFingerprints);

  const newFingerprints: string[] = [];
  for (const fp of activeByFingerprint.keys()) {
    if (!openSet.has(fp)) newFingerprints.push(fp);
  }

  const clearedFingerprints: string[] = [];
  for (const fp of openSet) {
    if (!activeByFingerprint.has(fp)) clearedFingerprints.push(fp);
  }

  return { activeByFingerprint, newFingerprints, clearedFingerprints };
}