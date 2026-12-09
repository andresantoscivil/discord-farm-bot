import { createServer } from 'node:http';

const MOCK_USER = 'test-user';
const MOCK_PASS = 'test-pass';
const SESSION = 'mock-hub-session';

const attentionPayload = {
  count: 1,
  items: [
    {
      id: 9001,
      kind: 'no_internet',
      kind_label: 'No internet',
      house: 'chris',
      tag: 'CHRIS 008',
      message: 'Mock device has no internet.',
      created_at: new Date().toISOString(),
    },
  ],
  other: [],
};

function readBody(req: import('node:http').IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function hubSessionFromCookie(header: string | undefined): string | null {
  if (!header) return null;
  const match = header.match(/hub_session=([^;]+)/);
  return match?.[1] ?? null;
}

const server = createServer(async (req, res) => {
  const url = req.url ?? '';

  if (req.method === 'POST' && url === '/api/login') {
    const raw = await readBody(req);
    let body: { username?: string; password?: string } = {};
    try {
      body = JSON.parse(raw) as { username?: string; password?: string };
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'bad request' }));
      return;
    }
    if (body.username !== MOCK_USER || body.password !== MOCK_PASS) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Incorrect username or password.' }));
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Set-Cookie': `hub_session=${SESSION}; Path=/; HttpOnly`,
    });
    res.end(JSON.stringify({ ok: true, user: { username: MOCK_USER, superAdmin: true } }));
    return;
  }

  if (req.method === 'GET' && url === '/auto/api/ui/me') {
    const session = hubSessionFromCookie(req.headers.cookie);
    if (session !== SESSION) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'not signed in' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ user: { username: MOCK_USER, can_control: true } }));
    return;
  }

  if (req.method === 'GET' && url.startsWith('/auto/api/ui/overview')) {
    const session = hubSessionFromCookie(req.headers.cookie);
    if (session !== SESSION) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'not signed in' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        houses: {
          chris: {
            enabled: true,
            online: true,
            phones: [],
          },
        },
      }),
    );
    return;
  }

  if (req.method === 'GET' && url.startsWith('/auto/api/ui/attention')) {
    const session = hubSessionFromCookie(req.headers.cookie);
    if (session !== SESSION) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'not signed in' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(attentionPayload));
    return;
  }

  res.writeHead(404);
  res.end();
});

const port = Number(process.env.MOCK_HIVE_PORT ?? 3099);
server.listen(port, () => {
  console.log(`Mock Hive listening on http://127.0.0.1:${port}`);
  console.log(`Login: ${MOCK_USER} / ${MOCK_PASS}`);
});