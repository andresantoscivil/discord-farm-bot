/**
 * PM2 production config. Run from project root:
 *   pm2 start ecosystem.config.cjs
 *
 * Requires Node 24+ and a `.env` file beside this config (never commit it).
 * Keep instances: 1 — two processes with one DISCORD_TOKEN cause interaction failures.
 */
module.exports = {
  apps: [
    {
      name: 'discord-farm-bot',
      script: 'node_modules/tsx/dist/cli.mjs',
      args: '--env-file=.env src/index.ts',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};