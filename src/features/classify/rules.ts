import type { AlertGroup, PersonKey, ReminderSchedule } from './types.js';

export const REMINDER_30M_3: ReminderSchedule = {
  intervalMs: 30 * 60_000,
  maxReminders: 3,
  reminderPeople: {
    1: ['venomvb', 'ladynanita'],
    2: ['venomvb', 'ladynanita'],
    3: ['venomvb', 'ladynanita', 'andresantos'],
  },
};

export const REMINDER_2H_3: ReminderSchedule = {
  intervalMs: 2 * 60 * 60_000,
  maxReminders: 3,
};

export const G1_PEOPLE: readonly PersonKey[] = ['venomvb', 'ladynanita'];

export const G2_MATT_PEOPLE: readonly PersonKey[] = ['andresantos', 'amanda'];
export const G2_CHRIS_PEOPLE: readonly PersonKey[] = ['andresantos', 'chris'];
export const G2_BOXES_PEOPLE: readonly PersonKey[] = ['amanda', 'iadonis'];

export const G3_PEOPLE: readonly PersonKey[] = [
  'buono',
  'andresantos',
  'venomvb',
  'ladynanita',
];

export const G4_PEOPLE: readonly PersonKey[] = ['andresantos', 'iadonis'];
export const G5_PEOPLE: readonly PersonKey[] = ['buono', 'jotajota'];

export const G1_KINDS = new Set(['run_failed', 'unknown_post']);

export const G4_KINDS = new Set([
  'proxy_down',
  'storage_full',
  'api_cap',
  'late_post',
  'api_not_found',
  'typing_pasted',
]);

export const CONNECTIVITY_CAUSES = new Set(['phone_offline', 'no_internet']);

export const CONNECTIVITY_TEXT_PATTERNS = [
  'phone disconnected',
  'disconnected from the pc',
  'adb trouble',
  "adb couldn't reach the phone",
  'weak network',
  'sending the file',
] as const;

export const ACCOUNT_TEXT_PATTERN = /\b(locked|suspended|banned)\b/i;

/** Account integrity / identity checks (e.g. Instagram “confirm it's a real person”). */
export const ACCOUNT_INTEGRITY_TEXT_PATTERNS = [
  "confirm it's a real person",
  'confirm it is a real person',
  "confirm you're a real person",
  'confirm you are a real person',
  'asking this account to confirm',
  'confirm you are human',
  "confirm you're human",
] as const;

export function peopleForConnectivityLane(lane: 'matt' | 'chris' | 'boxes'): readonly PersonKey[] {
  switch (lane) {
    case 'matt':
      return G2_MATT_PEOPLE;
    case 'chris':
      return G2_CHRIS_PEOPLE;
    default:
      return G2_BOXES_PEOPLE;
  }
}

export function alertGroupForLane(lane: 'matt' | 'chris' | 'boxes'): AlertGroup {
  switch (lane) {
    case 'matt':
      return 'g2_matt';
    case 'chris':
      return 'g2_chris';
    default:
      return 'g2_boxes';
  }
}