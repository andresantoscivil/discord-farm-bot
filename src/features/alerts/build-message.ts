import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  type MessageCreateOptions,
  type MessageEditOptions,
  MessageFlags,
  TextDisplayBuilder,
} from 'discord.js';
import type { AlertRow } from '../../db/repositories/alerts.js';
import type { AttentionItem } from '../../hive/schemas.js';
import type { MentionResolution } from '../routing/mentions.js';
import { categoryLineFromAlert } from './category-line.js';

const SEVERITY_COLOR: Record<AttentionItem['severity'], number> = {
  error: 0xed_42_45,
  warning: 0xee_9b_00,
  info: 0x58_65_f2,
};

const IGNORED_COLOR = 0x95_a5_a6;

function titleFor(item: AttentionItem): string {
  return `${item.farmName} — ${item.errorLabel ?? item.errorType}`;
}

export type AlertDisplayMode = 'open' | 'silenced' | 'resolved' | 'ignored';

export function buildAlertMessageOptions(
  item: AttentionItem,
  alertId: number,
  mentions: MentionResolution,
  categoryLine?: string,
): MessageCreateOptions {
  const container = buildAlertContainer(item, alertId, mentions, 'open', undefined, categoryLine);
  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: {
      users: mentions.userIds,
      roles: mentions.roleIds,
    },
  };
}

export function buildAlertEditOptions(
  item: AttentionItem,
  alert: AlertRow,
  mentions: MentionResolution,
  mode: AlertDisplayMode,
  extra?: { resolvedBy?: string; categoryLine?: string },
): MessageEditOptions {
  const categoryLine = extra?.categoryLine ?? categoryLineFromAlert(alert);
  const container = buildAlertContainer(
    item,
    alert.id,
    mentions,
    mode,
    extra?.resolvedBy ?? alert.resolved_by ?? undefined,
    categoryLine,
  );
  return {
    content: null,
    embeds: [],
    attachments: [],
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: {
      users: mentions.userIds,
      roles: mentions.roleIds,
    },
  };
}

function buildAlertContainer(
  item: AttentionItem,
  alertId: number,
  mentions: MentionResolution,
  mode: AlertDisplayMode,
  resolvedBy?: string,
  categoryLine?: string,
): ContainerBuilder {
  const phone = item.phoneName ?? 'Phone';
  const serial = item.serial ? ` (${item.serial})` : '';
  const statusLine =
    mode === 'ignored'
      ? '### Problem ignored — no one resolved this after 3 reminders.'
      : mode === 'resolved'
        ? resolvedBy && /^\d{17,20}$/.test(resolvedBy)
          ? `### ✅ Resolved by <@${resolvedBy}>`
          : resolvedBy
            ? '### ✅ Resolved _(cleared on Hive)_'
            : '### ✅ Resolved'
        : mode === 'silenced'
          ? '_Snoozed — will surface again if still failing._'
          : '';

  const body = [
    `## ${titleFor(item)}`,
    categoryLine ?? '',
    mentions.mentionLine,
    `**${phone}**${serial}`,
    item.message,
    statusLine,
  ]
    .filter(Boolean)
    .join('\n');

  const accent =
    mode === 'ignored' ? IGNORED_COLOR : SEVERITY_COLOR[item.severity];

  const container = new ContainerBuilder()
    .setAccentColor(accent)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(body));

  if (mode === 'open' || mode === 'ignored') {
    const buttons = [
      new ButtonBuilder()
        .setCustomId(`hive:resolved:${alertId}`)
        .setLabel('Resolved')
        .setStyle(ButtonStyle.Success),
    ];
    if (mode === 'open') {
      buttons.push(
        new ButtonBuilder()
          .setCustomId(`hive:snooze:${alertId}`)
          .setLabel('Snooze')
          .setStyle(ButtonStyle.Secondary),
      );
    }
    buttons.push(
      new ButtonBuilder()
        .setLabel('Open in Hive')
        .setStyle(ButtonStyle.Link)
        .setURL(item.detailUrl),
    );
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons),
    );
  }

  return container;
}

export function buildUnreachableNotice(): MessageCreateOptions {
  const container = new ContainerBuilder()
    .setAccentColor(0xed_42_45)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        '## Hive is unreachable\nThe Farm Checker poller cannot reach Hive Phones after repeated failures. Check Hive uptime and `HIVE_USERNAME` / `HIVE_PASSWORD`.',
      ),
    );
  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}