export function categoryLineFromAlert(alert: {
  category: string | null;
  subcategory: string | null;
}): string | undefined {
  if (!alert.category) return undefined;
  return alert.subcategory
    ? `Category: ${alert.category} / ${alert.subcategory}`
    : `Category: ${alert.category}`;
}