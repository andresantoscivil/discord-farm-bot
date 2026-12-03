import type Database from 'better-sqlite3';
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

export function createRepositories(db: Database.Database): Repositories {
  return {
    alerts: new AlertsRepository(db),
    routingRules: new RoutingRulesRepository(db),
    guildSettings: new GuildSettingsRepository(db),
    alertEvents: new AlertEventsRepository(db),
  };
}
