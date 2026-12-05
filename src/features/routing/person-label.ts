/** Stored display label for a farm mention person (panel `username`). */
export function parsePersonLabel(raw: string): string | null {
  const label = raw.trim();
  if (label.length < 2 || label.length > 32) return null;
  return label;
}