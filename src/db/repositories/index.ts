import type { Sql } from '../sql.js';
import { AlertEventsRepository } from './alert-events.js';
import { AlertsRepository } from './alerts.js';
import { GuildSettingsRepository } from './guild-settings.js';
import { IncidentsRepository } from './incidents.js';
import { MonitoringBaselineRepository } from './monitoring-baseline.js';
import { GroupMembersRepository } from './group-members.js';
import { PeopleRepository } from './people.js';
import { RoutingRulesRepository } from './routing-rules.js';
import { DailyJobRunsRepository } from './daily-job-runs.js';
import { InstagramAccountsRepository } from './instagram-accounts.js';

export type Repositories = {
  alerts: AlertsRepository;
  routingRules: RoutingRulesRepository;
  guildSettings: GuildSettingsRepository;
  alertEvents: AlertEventsRepository;
  monitoringBaseline: MonitoringBaselineRepository;
  people: PeopleRepository;
  groupMembers: GroupMembersRepository;
  incidents: IncidentsRepository;
  instagramAccounts: InstagramAccountsRepository;
  dailyJobRuns: DailyJobRunsRepository;
};

export function createRepositories(sql: Sql): Repositories {
  return {
    alerts: new AlertsRepository(sql),
    routingRules: new RoutingRulesRepository(sql),
    guildSettings: new GuildSettingsRepository(sql),
    alertEvents: new AlertEventsRepository(sql),
    monitoringBaseline: new MonitoringBaselineRepository(sql),
    people: new PeopleRepository(sql),
    groupMembers: new GroupMembersRepository(sql),
    incidents: new IncidentsRepository(sql),
    instagramAccounts: new InstagramAccountsRepository(sql),
    dailyJobRuns: new DailyJobRunsRepository(sql),
  };
}
