export const PERSON_KEYS = [
  'venomvb',
  'ladynanita',
  'andresantos',
  'amanda',
  'chris',
  'buono',
  'iadonis',
  'jotajota',
] as const;

export type PersonKey = (typeof PERSON_KEYS)[number];

export type AlertGroup =
  | 'g1_posting'
  | 'g2_matt'
  | 'g2_chris'
  | 'g2_boxes'
  | 'g3_account'
  | 'g4_other'
  | 'g5_media';

export type ClassificationCategory =
  | 'posting'
  | 'connectivity'
  | 'account'
  | 'infra'
  | 'api'
  | 'media'
  | 'unknown';

export type ReminderSchedule = {
  intervalMs: number;
  maxReminders: number;
  /** 1-based reminder index → people; omitted slots use initialPeople */
  reminderPeople?: Partial<Record<1 | 2 | 3, readonly PersonKey[]>>;
};

export type ClassificationResult = {
  alertGroup: AlertGroup;
  category: ClassificationCategory;
  subcategory: string;
  matchedRule: string;
  initialPeople: readonly PersonKey[];
  reminder: ReminderSchedule | null;
};