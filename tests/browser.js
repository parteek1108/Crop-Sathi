import { isolatedMongo } from './mongo.js';
const mongo = await isolatedMongo();
// Run against an isolated database and profile. Does not read or send SMS credentials.
import { chromium } from 'playwright-core';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { once } from 'node:events';
const dir = mkdtempSync(join(tmpdir(), 'crop-sathi-browser-'));
Object.assign(process.env, {
  NODE_ENV: 'development',
  CROP_SATHI_DATA_DIR: join(dir, 'data'),
  CROP_SATHI_SKIP_IMPORT: 'true',
  TWILIO_ACCOUNT_SID: '',
  TWILIO_AUTH_TOKEN: '',
  TWILIO_VERIFY_SERVICE_SID: '',
  REQUIRE_SMS: 'false',
  COOKIE_SECURE: 'false',
  DATA_GOV_IN_API_KEY: '',
});
const { default: app } = await import('../server/index.js');
const { db, client } = await import('../server/utils/store.js');
const { closePrices } = await import('../server/routes/marketPrices.js');
const original = globalThis.fetch;
// Browser tests must stay deterministic and never send paid requests.
globalThis.fetch = async (url, opts) => {
  const host = new URL(url).hostname;
  if (host === 'verify.twilio.com') {
    const to = '+91' + (opts.body.get('To')?.slice(-10) || '9000000102');
    const approved = opts.body.get('Code') === '123987';
    return Response.json({
      status: approved ? 'approved' : 'pending',
      to,
      sid: 'VE' + 'd'.repeat(32),
    });
  }
  if (host === '127.0.0.1') return original(url, opts);
  throw Error('External connection disabled by browser test');
};
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const errors = [];
let context, page;
async function start() {
  context = await chromium.launchPersistentContext(join(dir, 'profile'), {
    ...(process.env.BROWSER_BIN
      ? { executablePath: process.env.BROWSER_BIN }
      : { channel: process.platform === 'win32' ? 'msedge' : 'chrome' }),
    headless: true,
    viewport: { width: 390, height: 844 },
  });
  page = context.pages()[0];
  page.setDefaultTimeout(7000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
}
const click = (name) => page.getByRole('button', { name, exact: true }).click();
const fill = (name, value) => page.locator('[name="' + name + '"]').fill(value);
const visible = (text) => page.getByText(text, { exact: true }).first().waitFor();
const screen = async (name) => {
  if (process.env.QA_SHOTS)
    await page.screenshot({ path: join(process.env.QA_SHOTS, name + '.png'), fullPage: true });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    'Overflow in ' + name,
  );
};
const signup = async () => {
  await page.goto(base + '/farmer-profile');
  await click('Sign up');
  await fill('name', 'Browser Farmer');
  await click('Use mobile number instead');
  await fill('phone', '9000000101');
  await fill('location', 'Jind, Haryana');
  await fill('password', 'Only-For-Testing');
  await click('Create account');
  await visible('Browser Farmer');
};
try {
  await start();
  await signup();
  assert.ok(
    (await context.cookies()).find((c) => c.name === 'cropsathi' && c.httpOnly && c.expires > 0),
  );
  await page.reload();
  await visible('Browser Farmer');
  await page.route(
    '**/api/auth/session',
    (route) => route.fulfill({ status: 503, json: { message: 'Account database unavailable.' } }),
    { times: 1 },
  );
  await page.reload();
  await page.getByText(/Account database unavailable/).waitFor();
  assert.ok(page.url().endsWith('/farmer-profile'));
  await visible('Browser Farmer');
  assert.equal(await page.getByText(/Account database unavailable/).count(), 0);
  console.log('PASS temporary session failure on reload recovers without another login');
  await context.close();
  await start();
  await page.goto(base + '/farmer-profile');
  await visible('Browser Farmer');
  await click('Add crop');
  await fill('area', '2');
  await fill('variety', 'HD-2967');
  await click('Save crop');
  await visible('Wheat HD-2967');
  await screen('profile');
  await page.goto(base + '/market-prices?crop=Wheat');
  await page.getByText('Set a target price', { exact: true }).click();
  await fill('price', '2400');
  await click('Save target');
  await page.getByText(/Target saved/).waitFor();
  await page.goto(base + '/');
  await page.getByText(/Target ₹2,400/).waitFor();
  await page.goto(base + '/farmer-profile');
  await visible('Browser Farmer');
  console.log('PASS signup, automatic sign-in, reload, browser restart and crop creation');
  await page.getByRole('link', { name: 'Farm diary', exact: true }).click();
  for (const [type, title, amount] of [
    ['Expense', 'Seeds', '1500.50'],
    ['Sale', 'Grain', '5000'],
    ['Task', 'Review field', ''],
  ]) {
    await click('Add entry');
    await click(type);
    await fill('title', title);
    if (amount) await fill('amount', amount);
    await page.locator('[name=cropId]').selectOption({ index: 1 });
    await click('Save entry');
    await visible(title);
  }
  await visible('₹3,499.50');
  await click('Change task status');
  await page.locator('.finished').waitFor();
  await screen('diary');
  await page.reload();
  await visible('₹3,499.50');
  await page.locator('.finished').waitFor();
  console.log('PASS financial entries, balance and task completion survive refresh');
  await page.goto(base + '/farmer-profile');
  await click('Change location');
  await fill('location', 'Radaur, Haryana');
  await click('Save location');
  await page.getByText(/Radaur, Yamunanagar/).waitFor();
  await click('Remove crop');
  await visible('Planted crops (0)');
  await click('Log out');
  await visible('Welcome back');
  await page.goto(base + '/diary');
  await visible('Welcome back');
  await fill('identifier', '9000000101');
  await fill('password', 'wrong-password');
  await page.locator('form').getByRole('button', { name: 'Log in', exact: true }).click();
  await visible('Incorrect mobile number or password.');
  await fill('password', 'Only-For-Testing');
  await page.locator('form').getByRole('button', { name: 'Log in', exact: true }).click();
  await visible('₹3,499.50');
  await click('Log out');
  await visible('Welcome back');
  console.log(
    'PASS location update, crop removal retaining records, logout, wrong password, protected redirect',
  );
  await page.goto(base + '/');
  await page.locator('button.picker').click();
  await fill('town', 'करनाल');
  await click('Use this location');
  await page.locator('.picker', { hasText: 'Karnal' }).first().waitFor();
  await click('हिंदी');
  await page.getByText('मेरा खेत', { exact: true }).waitFor();
  await page.reload();
  await visible('English');
  await click('English');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText(/Cannot reach the server/).waitFor();
  await visible('Crop planner');
  await context.setOffline(false);
  await page.goto(base + '/contact');
  await fill('name', 'Browser Farmer');
  await fill('subject', 'Crop details');
  await fill('message', 'Request for local varieties');
  await click('Save feedback');
  await visible('Feedback saved. Thank you.');
  Object.assign(process.env, {
    TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32),
    TWILIO_AUTH_TOKEN: 'b'.repeat(32),
    TWILIO_VERIFY_SERVICE_SID: 'VA' + 'c'.repeat(32),
  });
  await page.goto(base + '/login');
  await click('Sign up');
  await fill('name', 'OTP Test');
  await click('Use mobile OTP instead');
  await fill('phone', '9000000102');
  await fill('location', 'Karnal');
  await fill('password', 'Only-For-Testing');
  await click('Continue');
  await click('Send SMS code');
  await page.locator('[autocomplete=one-time-code]').fill('000001');
  await click('Verify and continue');
  await visible('Incorrect or expired OTP. Try again.');
  await page.locator('[autocomplete=one-time-code]').fill('123987');
  await click('Verify and continue');
  await visible('OTP Test');
  await click('Log out');
  await db.collection('attempts').deleteMany({});
  await click('Log in with SMS code');
  await fill('phone', '9000000102');
  await click('Continue');
  await click('Send SMS code');
  await page.locator('[autocomplete=one-time-code]').fill('123987');
  await click('Verify and continue');
  await visible('OTP Test');
  console.log(
    'PASS price watch and SMS onboarding/login screens using isolated provider responses (no SMS sent)',
  );
  await click('Log out');
  await click('Sign up');
  await fill('name', 'Username Farmer');
  await fill('username', 'new_Farm2');
  await fill('location', 'Jind');
  await fill('password', 'Only-For-Testing');
  await screen('name-signup');
  await click('Create account');
  await visible('Username Farmer');
  await page.getByText(/@new_farm2/).waitFor();
  await page.reload();
  await visible('Username Farmer');
  await click('Log out');
  await fill('identifier', 'NEW_farm2');
  await fill('password', 'Only-For-Testing');
  await page.locator('form').getByRole('button', { name: 'Log in', exact: true }).click();
  await visible('Username Farmer');
  await screen('name-profile');
  console.log('PASS username signup, persistence, profile and password login with SMS enabled');
  assert.deepEqual(errors, []);
  console.log(
    'PASS Hindi town lookup, language persistence, offline app shell, feedback and JavaScript error checks',
  );
} catch (error) {
  console.error(
    (
      await page
        ?.locator('body')
        .innerText()
        .catch(() => '')
    )?.slice(0, 1000),
  );
  throw error;
} finally {
  await context?.close();
  server.closeAllConnections();
  server.close();
  await client.close();
  await mongo.stop();
  closePrices();
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
