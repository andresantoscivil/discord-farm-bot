import type { AlertGroup } from './types.js';

export const ALERT_GROUP_OPTIONS: readonly { value: AlertGroup; name: string }[] = [
  { value: 'g1_posting', name: 'G1 Posting' },
  { value: 'g2_matt', name: 'G2 Connectivity (Matt)' },
  { value: 'g2_chris', name: 'G2 Connectivity (Chris)' },
  { value: 'g2_boxes', name: 'G2 Connectivity (Boxes)' },
  { value: 'g3_account', name: 'G3 Account' },
  { value: 'g4_other', name: 'G4 Other' },
  { value: 'g5_media', name: 'G5 Media' },
];

export function isAlertGroup(value: string): value is AlertGroup {
  return ALERT_GROUP_OPTIONS.some((o) => o.value === value);
}

export function alertGroupLabel(group: AlertGroup): string {
  return ALERT_GROUP_OPTIONS.find((o) => o.value === group)?.name ?? group;
}