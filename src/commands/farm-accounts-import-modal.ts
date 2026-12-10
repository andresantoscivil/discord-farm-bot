import {
  type ChatInputCommandInteraction,
  GuildMember,
  MessageFlags,
  type ModalSubmitInteraction,
  TextInputStyle,
} from 'discord.js';
import { LabelBuilder, ModalBuilder, TextInputBuilder } from '@discordjs/builders';
import type { AppContext } from '../app/context.js';
import {
  MAX_BULK_IMPORT,
  parseInstagramUsernameList,
} from '../features/accounts/parse-usernames.js';
import { canManagePanel } from '../features/routing/panel-access.js';

const MODAL_PREFIX = 'hive:accounts-import:';
const INPUT_USERNAMES = 'instagram_usernames';

export function accountsImportModalCustomId(guildId: string): string {
  return `${MODAL_PREFIX}${guildId}`;
}

export function parseAccountsImportModalCustomId(customId: string): { guildId: string } | null {
  if (!customId.startsWith(MODAL_PREFIX)) return null;
  const guildId = customId.slice(MODAL_PREFIX.length);
  return guildId ? { guildId } : null;
}

function buildImportModal(guildId: string): ModalBuilder {
  const usernamesLabel = new LabelBuilder()
    .setLabel('Instagram usernames')
    .setDescription(`One per line (up to ${MAX_BULK_IMPORT} in one paste). @ is optional.`)
    .setTextInputComponent(
      new TextInputBuilder()
        .setCustomId(INPUT_USERNAMES)
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMaxLength(4000)
        .setPlaceholder('creator_one\ncreator_two\n@creator_three'),
    );

  return new ModalBuilder()
    .setCustomId(accountsImportModalCustomId(guildId))
    .setTitle('Import Instagram accounts')
    .addLabelComponents(usernamesLabel);
}

/** `/farm-accounts import` — opens paste modal (do not defer first). */
export async function openFarmAccountsImportModal(
  interaction: ChatInputCommandInteraction,
  ctx: AppContext,
  guildId: string,
): Promise<void> {
  const member = interaction.member instanceof GuildMember ? interaction.member : null;
  if (!(await canManagePanel(ctx, guildId, member))) {
    await interaction.reply({
      content: 'You need Manage Server permission or the configured admin role.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.showModal(buildImportModal(guildId));
}

export async function handleFarmAccountsImportModalSubmit(
  interaction: ModalSubmitInteraction,
  ctx: AppContext,
): Promise<void> {
  const parsed = parseAccountsImportModalCustomId(interaction.customId);
  if (!parsed || !interaction.inGuild() || interaction.guildId !== parsed.guildId) {
    await interaction.reply({
      content: 'Invalid form session. Run `/farm-accounts import` again.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const member = interaction.member instanceof GuildMember ? interaction.member : null;
  if (!(await canManagePanel(ctx, parsed.guildId, member))) {
    await interaction.reply({
      content: 'You need Manage Server permission or the configured admin role.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const raw = interaction.fields.getTextInputValue(INPUT_USERNAMES);
  const list = parseInstagramUsernameList(raw);

  if (list.valid.length === 0) {
    const hint =
      list.invalid.length > 0
        ? `None were valid. Examples of bad tokens: ${list.invalid.slice(0, 5).join(', ')}`
        : 'Paste at least one Instagram username (one per line).';
    await interaction.reply({ content: hint, flags: MessageFlags.Ephemeral });
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  let added = 0;
  let duplicate = 0;
  let stoppedByLimit = false;

  for (const username of list.valid) {
    const result = await ctx.repos.instagramAccounts.add(parsed.guildId, username);
    if (result.ok) {
      added += 1;
      continue;
    }
    if (result.reason === 'limit') {
      stoppedByLimit = true;
      break;
    }
    duplicate += 1;
  }

  const lines = [
    `**Import result**`,
    `Added: **${added}**`,
    duplicate > 0 ? `Already on roster: ${duplicate}` : null,
    list.invalid.length > 0 ? `Invalid tokens: ${list.invalid.length}` : null,
    list.overflowCount > 0
      ? `Not imported (>${MAX_BULK_IMPORT} in one paste): ${list.overflowCount}`
      : null,
    stoppedByLimit ? 'Stopped: server reached the maximum of 200 monitored accounts.' : null,
  ].filter(Boolean);

  await interaction.editReply({ content: lines.join('\n') });
}