import type { Sql } from '../sql.js';
import { AlertEventsRepository } from './alert-events.js';
import { AlertsRepository } from './alerts.js';
import { GuildSettingsRepository } from './guild-settings.js';
import { RoutingRulesRepository } from './routing-rules.js';

export type Repositories = {
  alerts: AlertsRepository;
  routingRules: RoutingRulesRepository;
  guildSettings: GuildSettingsRepository;
  alertEvents: AlertEventsRepository;
};

export function createRepositories(sql: Sql): Repositories {
  return {
    alerts: new AlertsRepository(sql),
    routingRules: new RoutingRulesRepository(sql),
    guildSettings: new GuildSettingsRepository(sql),
    alertEvents: new AlertEventsRepository(sql),
  };
}
