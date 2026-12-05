import type { AttentionItem } from '../../hive/schemas.js';
import {
  ACCOUNT_INTEGRITY_TEXT_PATTERNS,
  ACCOUNT_TEXT_PATTERN,
  alertGroupForLane,
  CONNECTIVITY_CAUSES,
  CONNECTIVITY_TEXT_PATTERNS,
  G1_KINDS,
  G1_PEOPLE,
  G3_PEOPLE,
  G4_KINDS,
  G4_PEOPLE,
  G5_PEOPLE,
  peopleForConnectivityLane,
  REMINDER_2H_3,
  REMINDER_30M_3,
} from './rules.js';
import type { ClassificationResult } from './types.js';
import type { HiveSignals } from '../../hive/schemas.js';

function signals(item: AttentionItem): HiveSignals {
  return item.signals ?? {};
}

function itemKind(item: AttentionItem): string {
  return item.kind ?? item.errorType;
}

function textBlob(item: AttentionItem): string {
  const s = signals(item);
  return [
    item.message,
    s.reason,
    s.cause_text,
    s.step,
    s.error,
    s.last_action,
    item.errorLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function connectivityMatchedRule(item: AttentionItem): string | null {
  const cause = signals(item).cause;
  if (cause && CONNECTIVITY_CAUSES.has(cause)) {
    return `cause:${cause}`;
  }
  const blob = textBlob(item);
  for (const pattern of CONNECTIVITY_TEXT_PATTERNS) {
    if (blob.includes(pattern)) return `text:${pattern}`;
  }
  return null;
}

function hasConnectivitySignal(item: AttentionItem): boolean {
  return connectivityMatchedRule(item) !== null;
}

function accountMatchedRule(item: AttentionItem): string | null {
  const kind = itemKind(item);
  if (kind === 'account_gone') return 'kind:account_gone';
  if (signals(item).cause === 'account_blocked') return 'cause:account_blocked';
  const blob = textBlob(item);
  for (const pattern of ACCOUNT_INTEGRITY_TEXT_PATTERNS) {
    if (blob.includes(pattern)) return `text:${pattern}`;
  }
  if (ACCOUNT_TEXT_PATTERN.test(blob)) return 'text:account_status';
  return null;
}

export type PhoneLane = 'matt' | 'chris' | 'boxes';

export function phoneLaneFromItem(item: AttentionItem): PhoneLane {
  const tag = (item.phoneName ?? item.tag ?? '').toUpperCase();
  if (tag.includes('MATT')) return 'matt';
  if (tag.includes('CHRIS')) return 'chris';
  const house = (item.house ?? item.farmId).toLowerCase();
  if (house === 'matt') return 'matt';
  if (house === 'chris') return 'chris';
  return 'boxes';
}

function isG1Candidate(item: AttentionItem): boolean {
  if (G1_KINDS.has(itemKind(item))) return true;
  if (signals(item).story_share === true) return true;
  return false;
}

function postingSubcategory(item: AttentionItem): string {
  const kind = itemKind(item);
  if (kind === 'unknown_post') return 'unknown_post';
  if (signals(item).story_share === true) return 'story_share';
  if (signals(item).failed_twice === true) {
    const blob = textBlob(item);
    if (blob.includes('tapping story') || blob.includes('story')) {
      return 'failed_twice_story';
    }
    return 'failed_twice';
  }
  return 'failed_run';
}

function connectivitySubcategory(item: AttentionItem, rule: string): string {
  if (itemKind(item) === 'no_internet') return 'no_internet';
  if (signals(item).cause === 'phone_offline' || rule.includes('disconnected')) {
    return 'usb_disconnect';
  }
  if (rule.includes('adb')) return 'adb';
  if (rule.includes('weak network')) return 'weak_network';
  if (signals(item).cause === 'no_internet') return 'no_internet';
  return 'phone_offline';
}

function accountSubcategory(item: AttentionItem): string {
  const blob = textBlob(item);
  for (const pattern of ACCOUNT_INTEGRITY_TEXT_PATTERNS) {
    if (blob.includes(pattern)) return 'integrity_check';
  }
  if (/\breal person\b/i.test(blob) || /\bconfirm\b.*\bhuman\b/i.test(blob)) {
    return 'integrity_check';
  }
  if (/\blocked\b/i.test(blob)) return 'locked';
  if (/\bsuspended\b/i.test(blob)) return 'suspended';
  if (/\bbanned\b/i.test(blob)) return 'banned';
  if (itemKind(item) === 'account_gone') return 'gone';
  return 'gone';
}

function infraSubcategory(kind: string): string {
  if (kind === 'proxy_down') return 'proxy_down';
  if (kind === 'storage_full') return 'storage_full';
  if (kind === 'typing_pasted') return 'typing_keyboard';
  return 'unknown';
}

function apiSubcategory(kind: string): string {
  if (kind === 'api_cap') return 'api_cap';
  if (kind === 'api_not_found') return 'api_not_found';
  if (kind === 'late_post') return 'late_post';
  return 'unknown';
}

export function classifyAttention(item: AttentionItem): ClassificationResult {
  const accountRule = accountMatchedRule(item);
  if (accountRule) {
    return {
      alertGroup: 'g3_account',
      category: 'account',
      subcategory: accountSubcategory(item),
      matchedRule: accountRule,
      initialPeople: G3_PEOPLE,
      reminder: null,
    };
  }

  const kind = itemKind(item);
  const connectivityRule =
    kind === 'no_internet'
      ? 'kind:no_internet'
      : isG1Candidate(item) && hasConnectivitySignal(item)
        ? connectivityMatchedRule(item)
        : null;

  if (connectivityRule) {
    const lane = phoneLaneFromItem(item);
    return {
      alertGroup: alertGroupForLane(lane),
      category: 'connectivity',
      subcategory: connectivitySubcategory(item, connectivityRule),
      matchedRule: connectivityRule,
      initialPeople: peopleForConnectivityLane(lane),
      reminder: REMINDER_2H_3,
    };
  }

  if (isG1Candidate(item)) {
    return {
      alertGroup: 'g1_posting',
      category: 'posting',
      subcategory: postingSubcategory(item),
      matchedRule: `kind:${kind}`,
      initialPeople: G1_PEOPLE,
      reminder: REMINDER_30M_3,
    };
  }

  if (kind === 'media_failed') {
    return {
      alertGroup: 'g5_media',
      category: 'media',
      subcategory: 'media_failed',
      matchedRule: 'kind:media_failed',
      initialPeople: G5_PEOPLE,
      reminder: REMINDER_2H_3,
    };
  }

  const category: ClassificationResult['category'] = G4_KINDS.has(kind)
    ? kind === 'typing_pasted'
      ? 'infra'
      : ['api_cap', 'api_not_found', 'late_post'].includes(kind)
        ? 'api'
        : 'infra'
    : 'unknown';

  const subcategory =
    category === 'api'
      ? apiSubcategory(kind)
      : category === 'infra'
        ? infraSubcategory(kind)
        : 'unknown';

  return {
    alertGroup: 'g4_other',
    category,
    subcategory,
    matchedRule: `kind:${kind}`,
    initialPeople: G4_PEOPLE,
    reminder: REMINDER_2H_3,
  };
}

/** Whether this item should get a Discord alert card (red list + selected other kinds). */
export function shouldPostClassifiedAlert(
  item: AttentionItem,
  redFingerprints: ReadonlySet<string>,
): boolean {
  if (redFingerprints.has(item.fingerprint)) return true;
  if (item.list !== 'other') return false;
  const kind = item.kind ?? item.errorType;
  return kind === 'media_failed' || kind === 'typing_pasted';
}

export function reminderPeopleFor(
  classification: ClassificationResult,
  reminderNumber: 1 | 2 | 3,
): readonly import('./types.js').PersonKey[] {
  const schedule = classification.reminder;
  if (!schedule) return [];
  const override = schedule.reminderPeople?.[reminderNumber];
  return override ?? classification.initialPeople;
}