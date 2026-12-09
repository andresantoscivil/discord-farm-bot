import { z } from 'zod';
import { normalizeOverviewHouses } from './normalize-overview.js';

export const hiveSignalsSchema = z.object({
  reason: z.string().nullable().optional(),
  cause: z.string().nullable().optional(),
  cause_text: z.string().nullable().optional(),
  step: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  last_action: z.string().nullable().optional(),
  failed_twice: z.boolean().optional(),
  story_share: z.boolean().optional(),
});

export type HiveSignals = z.infer<typeof hiveSignalsSchema>;

/** Normalized item used by alerts, routing, and diff. */
export const attentionItemSchema = z.object({
  fingerprint: z.string().min(1),
  severity: z.enum(['error', 'warning', 'info']),
  errorType: z.string().min(1),
  errorLabel: z.string().optional(),
  farmId: z.string().min(1),
  farmName: z.string().min(1),
  house: z.string().optional(),
  tag: z.string().nullable().optional(),
  hiveId: z.number().optional(),
  kind: z.string().optional(),
  list: z.enum(['red', 'other']).optional(),
  app: z.string().nullable().optional(),
  phoneId: z.number().nullable().optional(),
  jobId: z.string().nullable().optional(),
  signals: hiveSignalsSchema.optional(),
  serial: z.string().optional(),
  phoneName: z.string().optional(),
  message: z.string().min(1),
  detailUrl: z.string().url(),
  assignedUserId: z.number().nullable().optional(),
  firstSeenAt: z.string().optional(),
  lastSeenAt: z.string().optional(),
});

export type AttentionItem = z.infer<typeof attentionItemSchema>;

/** GET /auto/api/ui/attention — one AttentionItem row. */
export const phoneHubAttentionItemSchema = z.object({
  id: z.number(),
  kind: z.string().min(1),
  kind_label: z.string().min(1),
  message: z.string().min(1),
  house: z.string().nullable(),
  tag: z.string().nullable(),
  created_at: z.string(),
  reason: z.string().nullable().optional(),
  cause: z.string().nullable().optional(),
  cause_text: z.string().nullable().optional(),
  step: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  last_action: z.string().nullable().optional(),
  failed_twice: z.boolean().optional(),
  story_share: z.boolean().optional(),
  app: z.string().nullable().optional(),
  phone_id: z.number().nullable().optional(),
  job_id: z.string().nullable().optional(),
});

export type PhoneHubAttentionItem = z.infer<typeof phoneHubAttentionItemSchema>;

export const phoneHubAttentionResponseSchema = z.object({
  count: z.number(),
  items: z.array(phoneHubAttentionItemSchema),
  other: z.array(phoneHubAttentionItemSchema).optional().default([]),
});

export type PhoneHubAttentionResponse = z.infer<typeof phoneHubAttentionResponseSchema>;

export type AttentionFetchResult = {
  serverTime: string;
  /** Red list — new Discord alerts only. */
  alertItems: AttentionItem[];
  /** Red + other — still open on Hive for auto-resolve diff. */
  stillOpenItems: AttentionItem[];
};

export const phoneHubMeResponseSchema = z.object({
  user: z.object({
    username: z.string().min(1),
  }),
});

const phoneHubOverviewPhoneStateSchema = z
  .object({
    code: z.string().optional(),
    since: z.string().optional(),
    offline_since: z.string().optional(),
    changed_at: z.string().optional(),
    at: z.string().optional(),
    offline_seconds: z.number().optional(),
    for_seconds: z.number().optional(),
  })
  .passthrough();

export const phoneHubOverviewPhoneSchema = z.object({
  id: z.coerce.number(),
  tag: z.string().nullable().optional(),
  house: z.string().nullable().optional(),
  state: phoneHubOverviewPhoneStateSchema.nullable().optional(),
});

export const phoneHubOverviewHouseSchema = z.object({
  enabled: z.boolean().optional(),
  online: z.boolean().optional(),
  phones: z.array(phoneHubOverviewPhoneSchema).optional().default([]),
});

export const phoneHubOverviewResponseSchema = z.object({
  houses: z
    .preprocess(normalizeOverviewHouses, z.record(phoneHubOverviewHouseSchema))
    .optional()
    .default({}),
});

export type PhoneHubOverviewResponse = z.infer<typeof phoneHubOverviewResponseSchema>;