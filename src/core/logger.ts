import pino from 'pino';
import type { Env } from '../config/env.js';

export function createLogger(env: Pick<Env, 'LOG_LEVEL'>) {
  const isDev = process.env.NODE_ENV !== 'production';
  return pino({
    level: env.LOG_LEVEL,
    transport: isDev
      ? {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard' },
        }
      : undefined,
  });
}

export type Logger = ReturnType<typeof createLogger>;
