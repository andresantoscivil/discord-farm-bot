import type { Logger } from './logger.js';

type ShutdownHandler = () => void | Promise<void>;

const handlers: ShutdownHandler[] = [];
let registered = false;

export function onShutdown(handler: ShutdownHandler) {
  handlers.push(handler);
}

export function registerShutdownSignals(log: Logger) {
  if (registered) return;
  registered = true;

  const run = async (signal: string) => {
    log.info({ signal }, 'Shutting down');
    for (const h of handlers) {
      try {
        await h();
      } catch (err) {
        log.error({ err }, 'Shutdown handler failed');
      }
    }
    process.exit(0);
  };

  process.on('SIGTERM', () => void run('SIGTERM'));
  process.on('SIGINT', () => void run('SIGINT'));
}
