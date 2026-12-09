/** Unique slash names (avoids clashing with other bots' /status, /panel). */
export const SLASH_COMMANDS = {
  status: 'farm-status',
  panel: 'farm-panel',
  oldProblems: 'farm-oldproblems',
  repostAlert: 'farm-repost-alert',
  analytics: 'farm-analytics',
  accounts: 'farm-accounts',
} as const;