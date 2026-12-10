import type { Env } from '../config/env.js';
import type { Logger } from '../core/logger.js';
import { newestPostTimestampMs } from './parse-post-times.js';

const DEFAULT_BASE = 'https://api.tikhub.io';
const REQUEST_TIMEOUT_MS = 45_000;

export type InstagramPostsResult =
  | { ok: true; newestPostMs: number | null }
  | { ok: false; error: string };

export class TikHubClient {
  constructor(
    private readonly env: Env,
    private readonly log: Logger,
  ) {}

  get configured(): boolean {
    return Boolean(this.env.TIKHUB_API_KEY?.trim());
  }

  async fetchInstagramNewestPostMs(username: string): Promise<InstagramPostsResult> {
    const key = this.env.TIKHUB_API_KEY?.trim();
    if (!key) {
      return { ok: false, error: 'TIKHUB_API_KEY is not set' };
    }

    const normalized = username.trim().replace(/^@+/, '');
    const base = (this.env.TIKHUB_BASE_URL ?? DEFAULT_BASE).replace(/\/$/, '');
    const url = new URL('/api/v1/instagram/v2/fetch_user_posts', base);
    url.searchParams.set('username', normalized);

    const attempt = async (): Promise<InstagramPostsResult> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${key}` },
          signal: controller.signal,
        });
        const text = await res.text();
        let body: unknown = {};
        try {
          body = text ? JSON.parse(text) : {};
        } catch {
          return { ok: false, error: `Invalid JSON from TikHub (${res.status})` };
        }

        if (res.status === 401 || res.status === 403) {
          return { ok: false, error: 'TikHub API key rejected' };
        }
        if (res.status === 404) {
          return { ok: false, error: 'Instagram user not found' };
        }
        if (!res.ok) {
          const msg =
            typeof body === 'object' && body && 'message' in body
              ? String((body as { message: string }).message)
              : `TikHub HTTP ${res.status}`;
          return { ok: false, error: msg };
        }

        const newestPostMs = newestPostTimestampMs(body);
        return { ok: true, newestPostMs };
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return { ok: false, error: 'TikHub request timed out' };
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'TikHub request failed',
        };
      } finally {
        clearTimeout(timer);
      }
    };

    const first = await attempt();
    if (first.ok) return first;
    if (first.error.includes('timed out')) {
      this.log.debug({ username: normalized }, 'Retrying TikHub after timeout');
      return attempt();
    }
    return first;
  }
}