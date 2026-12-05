import {
  type ChatInputCommandInteraction,
  GuildMember,
  MessageFlags,
  type ModalSubmitInteraction,
  TextInputStyle,
} from 'discord.js';
import {
  CheckboxGroupBuilder,
  CheckboxGroupOptionBuilder,
  LabelBuilder,
  ModalBuilder,
  TextInputBuilder,
} from '@discordjs/builders';
import type { AppContext } from '../app/context.js';
import {
  ALERT_GROUP_OPTIONS,
  alertGroupLabel,
  isAlertGroup,
} from '../features/classify/alert-groups.js';
import type { AlertGroup } from '../features/classify/types.js';
import { parsePersonLabel } from '../features/routing/person-label.js';
import { canManagePanel } from '../features/routing/panel-access.js';

const MODAL_PREFIX = 'hive:set-person:';
const INPUT_USERNAME = 'person_username';
const INPUT_GROUPS = 'person_groups';

export function setPersonModalCustomId(guildId: string, targetUserId: string): string {
  return `${MODAL_PREFIX}${guildId}:${targetUserId}`;
}

export function parseSetPersonModalCustomId(
  customId: string,
): { guildId: string; targetUserId: string } | null {
  if (!customId.startsWith(MODAL_PREFIX)) return null;
  const rest = customId.slice(MODAL_PREFIX.length);
  const colon = rest.indexOf(':');
  if (colon <= 0) return null;
  const guildId = rest.slice(0, colon);
  const targetUserId = rest.slice(colon + 1);
  if (!guildId || !targetUserId) return null;
  return { guildId, targetUserId };
}

function buildSetPersonModal(guildId: string, targetUserId: string): ModalBuilder {
  const checkboxGroup = new CheckboxGroupBuilder()
    .setCustomId(INPUT_GROUPS)
    .setMinValues(1)
    .setMaxValues(ALERT_GROUP_OPTIONS.length)
    .setOptions(
      ALERT_GROUP_OPTIONS.map((g) =>
        new CheckboxGroupOptionBuilder().setLabel(g.name).setValue(g.value),
      ),
    );

  const usernameLabel = new LabelBuilder()
    .setLabel('Username')
    .setTextInputComponent(
      new TextInputBuilder()
        .setCustomId(INPUT_USERNAME)
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(32)
        .setPlaceholder('e.g. ana_ops'),
    );

  const groupsLabel = new LabelBuilder()
    .setLabel('Alert groups')
    .setCheckboxGroupComponent(checkboxGroup);

  return new ModalBuilder()
    .setCustomId(setPersonModalCustomId(guildId, targetUserId))
    .setTitle('Register farm mention person')
    .addLabelComponents(usernameLabel, groupsLabel);
}

/** Slash `/farm-panel set-person` — user only; opens modal. */
export async function openSetPersonModal(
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

  const user = interaction.options.getUser('user', true);
  await interaction.showModal(buildSetPersonModal(guildId, user.id));
}

export async function handleSetPersonModalSubmit(
  interaction: ModalSubmitInteraction,
  ctx: AppContext,
): Promise<void> {
  const parsed = parseSetPersonModalCustomId(interaction.customId);
  if (!parsed || !interaction.inGuild() || interaction.guildId !== parsed.guildId) {
    await interaction.reply({
      content: 'Invalid form session. Run `/farm-panel set-person` again.',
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

  const label = parsePersonLabel(interaction.fields.getTextInputValue(INPUT_USERNAME));
  if (!label) {
    await interaction.reply({
      content: 'Username must be 2–32 characters.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const groupValues = interaction.fields.getCheckboxGroup(INPUT_GROUPS);
  const groups = groupValues.filter(isAlertGroup) as AlertGroup[];
  if (groups.length === 0) {
    await interaction.reply({
      content: 'Select at least one alert group.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  await ctx.repos.people.upsert(parsed.guildId, parsed.targetUserId, label);
  await ctx.repos.groupMembers.setGroupsForUser(parsed.guildId, parsed.targetUserId, groups);

  const groupNames = groups.map((g) => alertGroupLabel(g)).join(', ');
  await interaction.editReply({
    content: `Saved <@${parsed.targetUserId}> as \`${label}\` for: ${groupNames}.`,
  });
}