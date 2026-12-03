import { createServer } from 'node:http';

const attention = {
  serverTime: new Date().toISOString(),
  items: [
    {
      fingerprint: 'demo-offline-abc123',
      severity: 'error',
      errorType: 'offline',
      farmId: 'demo-farm',
      farmName: 'Demo Farm',
      serial: 'ABC123',
      phoneName: 'Phone 7',
      message: 'Device unreachable',
      detailUrl: 'https://phones.hivemarketingspace.com/auto/attention',
      assignedUserId: null,
      firstSeenAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString(),
    },
  ],
};

const server = createServer((req, res) => {
  const auth = req.headers.authorization;
  if (auth !== 'Bearer test-token') {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }

  if (req.url === '/api/bot/attention') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(attention));
    return;
  }

  if (req.url === '/api/bot/catalog') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        serverTime: new Date().toISOString(),
        farms: [{ id: 'demo-farm', name: 'Demo Farm' }],
        users: [],
      }),
    );
    return;
  }

  res.writeHead(404);
  res.end();
});

const port = Number(process.env.MOCK_HIVE_PORT ?? 3099);
server.listen(port, () => {
  console.log(`Mock Hive listening on http://127.0.0.1:${port}`);
});
