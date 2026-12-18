import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';

describe('Phase 1 Foundation — Health & Config', () => {
  let server;

  after(() => {
    if (server) {
      server.close();
    }
  });

  it('GET /api/health returns honest service and database status', async () => {
    const app = createApp();
    server = http.createServer(app);

    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();

    const response = await fetch(`http://127.0.0.1:${port}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.service, 'CampusShuttle API');
    assert.ok(['not_configured', 'disconnected', 'connected'].includes(body.database.status));
  });

  it('GET /api/unknown-route returns structured 404 JSON', async () => {
    const app = createApp();
    const tempServer = http.createServer(app);

    await new Promise((resolve) => tempServer.listen(0, resolve));
    const { port } = tempServer.address();

    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/does-not-exist`);
      const body = await response.json();

      assert.equal(response.status, 404);
      assert.equal(body.success, false);
      assert.match(body.message, /Route not found/);
    } finally {
      tempServer.close();
    }
  });
});
