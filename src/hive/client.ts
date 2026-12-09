import type { Env } from '../config/env.js';
import type { Logger } from '../core/logger.js';
import { mapPhoneHubItem, mergeStillOpenItems } from './map-attention.js';
import {
  type AttentionFetchResult,
  type PhoneHubOverviewResponse,
  phoneHubAttentionResponseSchema,
  phoneHubMeResponseSchema,
  phoneHubOverviewResponseLooseSchema,
  phoneHubOverviewResponseSchema,
} from './schemas.js';
import { normalizeOverviewHouses } from './normalize-overview.js';

const LOGIN_TIMEOUT_MS = 30_000;
const ATTENTION_TIMEOUT_MS = 130_000;
const OVERVIEW_TIMEOUT_MS = 130_000;

export class HiveApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'HiveApiError';
  }
}

function extractHubSession(headers: Headers): string | null {
  const fromGetSetCookie =
    typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [];
  const lines = fromGetSetCookie.length > 0 ? fromGetSetCookie : [];
  const single = headers.get('set-cookie');
  if (single) lines.push(single);
  for (const line of lines) {
    const match = line.match(/hub_session=([^;]+)/);
    if (match?.[1]) return match[1];
  }
  return null;
}

function parseErrorMessage(body: unknown, status: number): string {
  if (typeof body === 'object' && body && 'error' in body) {
    return String((body as { error: string }).error);
  }
  if (typeof body === 'object' && body && 'message' in body) {
    return String((body as { message: string }).message);
  }
  return `Hive HTTP ${status}`;
}

export class HiveClient {
  private sessionCookie: string | null = null;
  private loginPromise: Promise<void> | null = null;

  constructor(
    private readonly env: Env,
    private readonly log: Logger,
  ) {}

  get configured(): boolean {
    return Boolean(this.env.HIVE_USERNAME?.trim() && this.env.HIVE_PASSWORD?.trim());
  }

  async fetchAttention(): Promise<AttentionFetchResult> {
    const raw = await this.getUiJson(
      '/attention',
      phoneHubAttentionResponseSchema,
      false,
      ATTENTION_TIMEOUT_MS,
    );
    const base = this.env.HIVE_BASE_URL;
    const alertItems = raw.items.map((item) => mapPhoneHubItem(item, base, 'red'));
    const otherItems = (raw.other ?? []).map((item) => mapPhoneHubItem(item, base, 'other'));
    const stillOpenItems = mergeStillOpenItems([...alertItems, ...otherItems]);

    this.log.info(
      {
        count: raw.count,
        red: raw.items.length,
        other: raw.other?.length ?? 0,
        itemIds: raw.items.map((i) => i.id),
      },
      'Hive attention fetched',
    );

    return {
      serverTime: new Date().toISOString(),
      alertItems,
      stillOpenItems,
    };
  }

  /** Session check after login (smoke / diagnostics). */
  async fetchMe(): Promise<{ username: string }> {
    const body = await this.getUiJson('/me', phoneHubMeResponseSchema);
    return { username: body.user.username };
  }

  /** Offline phones tab (`GET /overview`). Heavy; do not poll faster than attention. */
  async fetchOverview(): Promise<PhoneHubOverviewResponse> {
    const raw = await this.getUiJson(
      '/overview',
      phoneHubOverviewResponseLooseSchema,
      false,
      OVERVIEW_TIMEOUT_MS,
    );
    return phoneHubOverviewResponseSchema.parse({
      houses: normalizeOverviewHouses(raw.houses),
    });
  }

  private async ensureLoggedIn(): Promise<void> {
    if (this.sessionCookie) return;
    if (this.loginPromise) {
      await this.loginPromise;
      return;
    }
    this.loginPromise = this.doLogin();
    try {
      await this.loginPromise;
    } finally {
      this.loginPromise = null;
    }
  }

  private async doLogin(): Promise<void> {
    const username = this.env.HIVE_USERNAME?.trim();
    const password = this.env.HIVE_PASSWORD;
    if (!username || !password) {
      throw new HiveApiError('HIVE_USERNAME and HIVE_PASSWORD are not set');
    }

    const url = new URL('/api/login', this.env.HIVE_BASE_URL);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LOGIN_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
        signal: controller.signal,
      });
      const text = await res.text();
      let body: unknown = {};
      try {
        body = text ? JSON.parse(text) : {};
      } catch {
        throw new HiveApiError(`Invalid JSON from Hive login (${res.status})`, res.status);
      }

      if (res.status === 429) {
        throw new HiveApiError(parseErrorMessage(body, res.status), 429);
      }
      if (res.status === 403) {
        throw new HiveApiError(parseErrorMessage(body, res.status), 403);
      }
      if (!res.ok) {
        throw new HiveApiError(parseErrorMessage(body, res.status), res.status);
      }

      const cookie = extractHubSession(res.headers);
      if (!cookie) {
        throw new HiveApiError('Login succeeded but hub_session cookie was missing');
      }
      this.sessionCookie = cookie;
      this.log.info({ username }, 'Hive session established');
    } catch (err) {
      if (err instanceof HiveApiError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new HiveApiError('Hive login timed out');
      }
      throw err instanceof Error ? err : new HiveApiError('Hive login failed');
    } finally {
      clearTimeout(timer);
    }
  }

  private clearSession(): void {
    this.sessionCookie = null;
  }

  private async getUiJson<T>(
    path: string,
    schema: { parse: (data: unknown) => T },
    retriedAuth = false,
    timeoutMs: number = ATTENTION_TIMEOUT_MS,
  ): Promise<T> {
    if (!this.configured) {
      throw new HiveApiError('HIVE_USERNAME and HIVE_PASSWORD are not set');
    }

    await this.ensureLoggedIn();

    const url = new URL(`/auto/api/ui${path}`, this.env.HIVE_BASE_URL);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        headers: {
          Cookie: `hub_session=${this.sessionCookie}`,
        },
        signal: controller.signal,
      });
      const text = await res.text();
      let body: unknown;
      try {
        body = text ? JSON.parse(text) : {};
      } catch {
        throw new HiveApiError(`Invalid JSON from Hive (${res.status})`, res.status);
      }

      if (res.status === 401 && !retriedAuth) {
        this.clearSession();
        await this.ensureLoggedIn();
        return this.getUiJson(path, schema, true, timeoutMs);
      }

      if (res.status === 404) {
        const msg = parseErrorMessage(body, res.status);
        if (msg.toLowerCase().includes('not found')) {
          throw new HiveApiError(
            'This PhoneHub account is not allowed into the Automation tab',
            404,
          );
        }
      }

      if (!res.ok) {
        throw new HiveApiError(parseErrorMessage(body, res.status), res.status);
      }

      return schema.parse(body);
    } catch (err) {
      if (err instanceof HiveApiError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new HiveApiError('Hive request timed out');
      }
      this.log.debug({ err, path }, 'Hive request failed');
      throw err instanceof Error ? err : new HiveApiError('Hive request failed');
    } finally {
      clearTimeout(timer);
    }
  }
}