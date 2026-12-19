import { isolatedMongo } from './mongo.js';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';
test('A fresh server process can restore the cookie and diary from MongoDB', async () => {
  const mongo = await isolatedMongo();
  const dir = mkdtempSync(join(tmpdir(), 'sathi-restart-'));
  let child;
  async function start() {
    child = spawn(process.execPath, ['start.js'], {
      env: {
        ...process.env,
        PORT: '0',
        BROWSER: 'none',
        CROP_SATHI_DATA_DIR: dir,
        CROP_SATHI_SKIP_IMPORT: 'true',
        NODE_ENV: 'development',
        COOKIE_SECURE: 'false',
        TWILIO_ACCOUNT_SID: '',
        TWILIO_AUTH_TOKEN: '',
        TWILIO_VERIFY_SERVICE_SID: '',
        REQUIRE_SMS: 'false',
      },
    });
    const reader = createInterface({ input: child.stdout });
    for await (const line of reader) {
      const address = line.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (address) return address[0] + 'api/';
    }
    throw Error('Server did not start');
  }
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const exit = once(child, 'exit');
    child.kill();
    await exit;
  }
  try {
    const base = await start();
    const r = await fetch(base + 'auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: '9000000010',
        password: 'Restart-Test',
        name: 'Test',
        location: 'Jind, Haryana',
      }),
    });
    assert.equal(r.status, 201);
    const cookie = r.headers.get('set-cookie').split(';')[0];
    const saved = await fetch(base + 'diary', {
      method: 'POST',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'task', day: '2026-02-21', title: 'Rain check' }),
    });
    assert.equal(saved.status, 201);
    await stop();
    const second = await start();
    const res = await fetch(second + 'diary', { headers: { cookie } });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data[0].title, 'Rain check');
  } finally {
    await stop();
    await mongo.stop();
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
});
