import { SlashCommandBuilder } from 'discord.js';
import { SLASH_COMMANDS } from './names.js';

export function buildSlashCommandBodies() {
  const panel = new SlashCommandBuilder()
    .setName(SLASH_COMMANDS.panel)
    .setDescription('Configure farm alert channel and mention routing')
    .addSubcommand((sc) =>
      sc.setName('view').setDescription('Show current alert channel, roles, and routing rules'),
    )
    .addSubcommand((sc) =>
      sc
        .setName('channel')
        .setDescription('Set the channel where Hive alerts are posted')
        .addChannelOption((opt) =>
          opt.setName('channel').setDescription('Alert channel').setRequired(true),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('fallback-role')
        .setDescription('Role mentioned when no routing rule matches')
        .addRoleOption((opt) =>
          opt.setName('role').setDescription('Fallback role').setRequired(true),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('admin-role')
        .setDescription('Role allowed to use this panel (in addition to Manage Server)')
        .addRoleOption((opt) =>
          opt.setName('role').setDescription('Admin role').setRequired(true),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('add-rule')
        .setDescription('Add a farm or error-type mention rule')
        .addStringOption((opt) =>
          opt
            .setName('match_type')
            .setDescription('What to match')
            .setRequired(true)
            .addChoices(
              { name: 'Farm ID', value: 'farm' },
              { name: 'Error type', value: 'error_type' },
            ),
        )
        .addStringOption((opt) =>
          opt
            .setName('match_value')
            .setDescription('Farm id (e.g. demo-farm) or error key (e.g. offline)')
            .setRequired(true),
        )
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to mention'))
        .addUserOption((opt) => opt.setName('user').setDescription('User to mention')),
    )
    .addSubcommand((sc) =>
      sc
        .setName('remove-rule')
        .setDescription('Remove a routing rule by id')
        .addIntegerOption((opt) =>
          opt.setName('rule_id').setDescription('Rule id from /farm-panel view').setRequired(true),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('set-person')
        .setDescription('Register someone for alert mentions (opens a form)')
        .addUserOption((opt) =>
          opt.setName('user').setDescription('Discord member').setRequired(true),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('remove-person')
        .setDescription('Remove a Discord user from farm mention routing')
        .addUserOption((opt) =>
          opt.setName('user').setDescription('Discord member to remove').setRequired(true),
        ),
    );

  const status = new SlashCommandBuilder()
    .setName(SLASH_COMMANDS.status)
    .setDescription('Show Farm Checker bot, database, and Hive poller status');

  const oldProblems = new SlashCommandBuilder()
    .setName(SLASH_COMMANDS.oldProblems)
    .setDescription(
      'List newest red Hive items (live; may take ~2 min). Ephemeral only—not the alert channel.',
    )
    .addIntegerOption((opt) =>
      opt
        .setName('count')
        .setDescription('How many newest red items to show (1–28)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(28),
    );

  const repostAlert = new SlashCommandBuilder()
    .setName(SLASH_COMMANDS.repostAlert)
    .setDescription('Repost one open Hive item to the alert channel to test mentions.')
    .addIntegerOption((opt) =>
      opt
        .setName('attention_id')
        .setDescription('Hive id from /farm-oldproblems (e.g. 840)')
        .setRequired(true)
        .setMinValue(1),
    );

  const analytics = new SlashCommandBuilder()
    .setName(SLASH_COMMANDS.analytics)
    .setDescription('Hive incident stats for this server (optional filter by Discord user)')
    .addIntegerOption((opt) =>
      opt
        .setName('days')
        .setDescription('How many days back to include (default 7)')
        .setMinValue(1)
        .setMaxValue(90),
    )
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Only incidents that mentioned or resolved this user'),
    );

  const accounts = new SlashCommandBuilder()
    .setName(SLASH_COMMANDS.accounts)
    .setDescription('Monitor Instagram accounts for posts older than 24 hours (TikHub)')
    .addSubcommand((sc) =>
      sc
        .setName('add')
        .setDescription('Add an Instagram username to the daily check roster')
        .addStringOption((opt) =>
          opt
            .setName('username')
            .setDescription('Instagram handle without @')
            .setRequired(true)
            .setMinLength(1)
            .setMaxLength(64),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('remove')
        .setDescription('Remove a username from the roster')
        .addStringOption((opt) =>
          opt.setName('username').setDescription('Instagram handle').setRequired(true),
        ),
    )
    .addSubcommand((sc) =>
      sc
        .setName('import')
        .setDescription('Open a form to paste up to 100 Instagram usernames at once'),
    )
    .addSubcommand((sc) => sc.setName('list').setDescription('List monitored Instagram accounts'))
    .addSubcommand((sc) =>
      sc
        .setName('check-now')
        .setDescription('Run the TikHub check now and post a summary to the alert channel'),
    );

  return [panel, status, oldProblems, repostAlert, analytics, accounts].map((c) => c.toJSON());
}