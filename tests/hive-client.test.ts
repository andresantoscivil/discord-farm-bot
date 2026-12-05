import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadEnvPartial } from '../src/config/env.js';
import { createLogger } from '../src/core/logger.js';
import { HiveApiError, HiveClient } from '../src/hive/client.js';

describe('HiveClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('logs in and fetches attention with hub_session cookie', async () => {
    const attentionPayload = {
      count: 1,
      items: [
        {
          id: 42,
          kind: 'run_failed',
          kind_label: 'Failed run',
          house: 'matt',
          tag: 'MATT 032',
          message: 'Something failed',
          created_at: '2026-12-03T20:11:54Z',
        },
      ],
      other: [],
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = input.toString();
        if (url.endsWith('/api/login')) {
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ ok: true, user: { username: 'bot' } }),
            headers: new Headers({ 'set-cookie': 'hub_session=abc123; Path=/' }),
          };
        }
        if (url.includes('/auto/api/ui/attention')) {
          expect(init?.headers).toMatchObject({ Cookie: 'hub_session=abc123' });
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify(attentionPayload),
            headers: new Headers(),
          };
        }
        throw new Error(`unexpected fetch: ${url}`);
      }),
    );

    const env = loadEnvPartial();
    env.HIVE_USERNAME = 'bot';
    env.HIVE_PASSWORD = 'secret';
    env.HIVE_BASE_URL = 'https://hive.test';
    const client = new HiveClient(env, createLogger(env));

    const res = await client.fetchAttention();
    expect(res.alertItems).toHaveLength(1);
    expect(res.alertItems[0]?.fingerprint).toBe('attn:42');
    expect(res.alertItems[0]?.errorType).toBe('run_failed');
    expect(res.stillOpenItems).toHaveLength(1);

    const fetchMock = fetch as ReturnType<typeof vi.fn>;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('retries once after 401 with a new login', async () => {
    let attentionCalls = 0;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = input.toString();
        if (url.endsWith('/api/login')) {
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ ok: true, user: {} }),
            headers: new Headers({ 'set-cookie': 'hub_session=newcookie; Path=/' }),
          };
        }
        if (url.includes('/auto/api/ui/attention')) {
          attentionCalls += 1;
          if (attentionCalls === 1) {
            return {
              ok: false,
              status: 401,
              text: async () => JSON.stringify({ error: 'not signed in' }),
              headers: new Headers(),
            };
          }
          expect(init?.headers).toMatchObject({ Cookie: 'hub_session=newcookie' });
          return {
            ok: true,
            status: 200,
            text: async () =>
              JSON.stringify({ count: 0, items: [], other: [] }),
            headers: new Headers(),
          };
        }
        throw new Error(`unexpected fetch: ${url}`);
      }),
    );

    const env = loadEnvPartial();
    env.HIVE_USERNAME = 'bot';
    env.HIVE_PASSWORD = 'secret';
    env.HIVE_BASE_URL = 'https://hive.test';
    const client = new HiveClient(env, createLogger(env));

    const res = await client.fetchAttention();
    expect(res.alertItems).toHaveLength(0);
    expect(attentionCalls).toBe(2);
  });

  it('throws HiveApiError on login 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        if (input.toString().endsWith('/api/login')) {
          return {
            ok: false,
            status: 401,
            text: async () => JSON.stringify({ error: 'Incorrect username or password.' }),
            headers: new Headers(),
          };
        }
        throw new Error('unexpected');
      }),
    );

    const env = loadEnvPartial();
    env.HIVE_USERNAME = 'bad';
    env.HIVE_PASSWORD = 'bad';
    env.HIVE_BASE_URL = 'https://hive.test';
    const client = new HiveClient(env, createLogger(env));

    await expect(client.fetchAttention()).rejects.toBeInstanceOf(HiveApiError);
  });
});