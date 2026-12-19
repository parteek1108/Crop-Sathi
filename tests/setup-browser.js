// Exercise the private setup and reloading of saved settings using a temporary directory.
import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { isolatedMongo } from './mongo.js';
const dir = mkdtempSync(join(tmpdir(), 'sathi-connect-'));
const mongo = await isolatedMongo();
const env = { ...process.env, BROWSER: 'none', CROP_SATHI_DATA_DIR: dir };
for (const k of ['MONGODB_URI', 'DATA_GOV_IN_API_KEY', 'REQUIRE_SMS']) delete env[k];
const setup = spawn(
  process.execPath,
  ['--import', './tests/provider-responses.js', 'server/configure.js', '--first'],
  { env },
);
const io = createInterface({ input: setup.stdout });
let browser;
try {
  let url;
  for await (const line of io)
    if (line.startsWith('http:')) {
      url = line;
      break;
    }
  assert.ok(url);
  browser = await chromium.launch({
    ...(process.env.BROWSER_BIN
      ? { executablePath: process.env.BROWSER_BIN }
      : { channel: process.platform === 'win32' ? 'msedge' : 'chrome' }),
  });

  const page = await browser.newPage({ viewport: { width: 1024, height: 900 } });
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  if (process.env.QA_SHOTS)
    await page.screenshot({ path: join(process.env.QA_SHOTS, 'connections.png'), fullPage: true });
  assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 403);
  await page.locator('[name=uri]').fill(mongo.getUri());
  await page.locator('#mongo button').click();
  await page.locator('#mongo .ok').waitFor();
  await page.locator('#mandi input').fill('bad');
  await page.locator('#mandi button').click();
  await page.locator('#mandi .error').waitFor();
  await page.locator('#mandi input').fill('example-key-for-tests');
  await page.locator('#mandi button').click();
  await page.locator('#mandi .ok').waitFor();
  await page.locator('#sms [name=service]').fill('VA' + '3'.repeat(32));
  await page.locator('#sms [name=key]').fill('client-internal-test');
  await page.locator('#sms [name=secret]').fill('not-a-real-secret');
  await page.locator('#sms button').click();
  await page.locator('#sms .ok').waitFor();
  const content = await page.content();
  const values = parseEnv(readFileSync(join(dir, 'services.env'), 'utf8'));
  assert.equal(values.MONGODB_URI, mongo.getUri());
  assert.equal(values.DATA_GOV_IN_API_KEY, 'example-key-for-tests');
  assert.equal(values.TWILIO_CLIENT_SECRET, 'not-a-real-secret');
  assert.ok(!content.includes('not-a-real-secret'));
  assert.ok(!content.includes('example-key-for-tests'));
  assert.deepEqual(errors, []);
  await page.locator('#finish').click();
  await page.locator('#notice', { hasText: 'Starting' }).waitFor();
  // Reload from a fresh process, away from any server/.env on this computer.
  copyFileSync('server/loadEnv.js', join(dir, 'loadEnv.mjs'));
  const restored = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
    import './loadEnv.mjs';
    const p = process.env;
    if(p.MONGODB_URI !== p.EXPECTED || p.DATA_GOV_IN_API_KEY !== 'example-key-for-tests'
      || p.TWILIO_CLIENT_SECRET !== 'not-a-real-secret' || p.REQUIRE_SMS !== 'true') process.exit(1);
  `,
    ],
    {
      cwd: dir,
      env: { ...env, CROP_SATHI_TEST_ENV: '', NODE_ENV: 'development', EXPECTED: mongo.getUri() },
    },
  );
  assert.equal(restored.status, 0);
  console.log(
    'PASS local setup, MongoDB read/write, rejected key, saved connections, masked values and request protection.',
  );
} finally {
  setup.kill();
  await browser?.close();
  await mongo.stop();
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
