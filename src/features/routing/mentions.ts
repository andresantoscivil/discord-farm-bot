import type { GuildSettingsRow } from '../../db/repositories/guild-settings.js';
import type { RoutingRuleRow } from '../../db/repositories/routing-rules.js';
import type { AttentionItem } from '../../hive/schemas.js';

export type MentionResolution = {
  mentionLine: string;
  userIds: string[];
  roleIds: string[];
};

/** Group roster + optional legacy routing rules + fallback role. */
export function resolveAlertMentions(
  item: AttentionItem,
  groupUserIds: string[],
  rules: RoutingRuleRow[],
  settings: GuildSettingsRow | undefined,
): MentionResolution {
  const userIds = new Set<string>(groupUserIds);
  const roleIds = new Set<string>();

  const farmRules = rules.filter(
    (r) => r.match_type === 'farm' && r.match_value === item.farmId,
  );
  const typeRules = rules.filter(
    (r) => r.match_type === 'error_type' && r.match_value === item.errorType,
  );

  const sorted = [...farmRules, ...typeRules].sort((a, b) => b.priority - a.priority);
  for (const rule of sorted) {
    if (rule.target_type === 'user') userIds.add(rule.target_id);
    else roleIds.add(rule.target_id);
  }

  if (userIds.size === 0 && roleIds.size === 0 && settings?.fallback_role_id) {
    roleIds.add(settings.fallback_role_id);
  }

  const parts = [...roleIds].map((id) => `<@&${id}>`).concat([...userIds].map((id) => `<@${id}>`));
  const mentionLine = parts.length
    ? parts.join(' ')
    : '_No people configured — use `/farm-panel set-person` (user, username, groups)._';

  return {
    mentionLine,
    userIds: [...userIds],
    roleIds: [...roleIds],
  };
}