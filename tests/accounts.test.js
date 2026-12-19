import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { isolatedMongo } from './mongo.js';
const mongo = await isolatedMongo();
process.env.NODE_ENV = 'test';
const { default: app } = await import('../server/index.js');
const { db, client, importLegacy, findUserByPhone } = await import('../server/utils/store.js');
const { hashPassword } = await import('../server/utils/password.js');
const { indiaToday } = await import('../server/utils/dates.js');
const { sendSMS, checkSMS } = await import('../server/utils/verify.js');
const { readForecast } = await import('../server/utils/forecast.js');
const realFetch = globalThis.fetch;
let base, server;
const keys = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_VERIFY_SERVICE_SID',
  'REQUIRE_SMS',
];
before(async () => {
  for (const k of keys) delete process.env[k];
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/';
});
after(async () => {
  server.close();
  await client.close();
  await mongo.stop();
});
async function send(api, body, cookie = '', method = body ? 'POST' : 'GET', headers = {}) {
  const r = await realFetch(base + api, {
    method,
    headers: { cookie, 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: r.status,
    body: await r.json(),
    cookie: r.headers.get('set-cookie')?.split(';')[0],
    raw: r.headers.get('set-cookie'),
  };
}
const user = {
  name: 'Test Farmer',
  phone: '9000000001',
  location: 'Jind, Haryana',
  password: 'unique-test-input',
};
test('Signup signs in immediately, remembers on request and revokes on logout', async () => {
  const r = await send('auth/signup', user);
  assert.equal(r.status, 201);
  assert.match(r.raw, /HttpOnly/);
  assert.match(r.raw, /SameSite=Lax/);
  assert.match(r.raw, /Max-Age=2592000/);
  assert.equal(r.body.user.geocoded, true);
  assert.ok(!('token' in r.body) && !('passwordHash' in r.body.user));
  assert.equal((await send('auth/session', null, r.cookie)).body.user.id, r.body.user.id);
  assert.equal((await send('auth/signup', { ...user, phone: '+91 ' + user.phone })).status, 409);
  assert.equal((await send('auth/login', { ...user, password: 'incorrect' })).status, 401);
  assert.equal((await send('auth/logout', {}, r.cookie)).status, 200);
  assert.equal((await send('auth/me', null, r.cookie)).status, 401);
  const short = await send('auth/login', { ...user, remember: false });
  assert.equal(short.status, 200);
  assert.doesNotMatch(short.raw, /Max-Age/);
  await db.collection('sessions').updateMany({}, { $set: { expires: new Date(0) } });
  assert.equal((await send('auth/me', null, short.cookie)).status, 401);
});
test('No cross-site writes, unverified OTP or duplicate concurrent signups', async () => {
  const body = { ...user, phone: '9000000002' };
  assert.equal(
    (await send('auth/signup', body, '', 'POST', { Origin: 'https://elsewhere.invalid' })).status,
    403,
  );
  const results = await Promise.all([send('auth/signup', body), send('auth/signup', body)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(
    (await send('auth/otp/send', { phone: user.phone, consent: true, purpose: 'login' })).status,
    503,
  );
  assert.equal((await send('auth/otp/login', { phone: user.phone, code: '556677' })).status, 503);
});
test('Farm diary and crops are scoped to the owner, money is stored in paise', async () => {
  const a = (await send('auth/login', user)).cookie;
  const b = (await send('auth/signup', { ...user, phone: '9000000003' })).cookie;
  const crop = { name: 'Wheat', area: 2, plantedDate: indiaToday() };
  assert.equal((await send('farmer/crops', { ...crop, plantedDate: '2026-02-30' }, a)).status, 400);
  const r = await send('farmer/crops', crop, a);
  assert.equal(r.status, 201);
  assert.equal(r.body.data.daysSincePlanting, 0);
  const entry = {
    day: indiaToday(),
    kind: 'expense',
    amount: '32.40',
    title: 'Seeds',
    cropId: r.body.data.id,
  };
  assert.equal((await send('diary', entry, b)).status, 400);
  assert.equal((await send('diary', { ...entry, amount: '-5' }, a)).status, 400);
  assert.equal((await send('diary', entry, a)).status, 201);
  assert.equal((await send('diary', null, a)).body.data[0].paise, 3240);
  const task = await send('diary', { ...entry, kind: 'task' }, a);
  const path = 'diary/' + task.body.id;
  assert.equal((await send(path, { done: true }, b, 'PATCH')).status, 404);
  assert.equal((await send(path, { done: true }, a, 'PATCH')).status, 200);
  assert.equal((await send(path, null, b, 'DELETE')).status, 404);
  assert.equal((await send('diary', null, b)).body.data.length, 0);
  assert.equal((await send('farmer/crops/' + entry.cropId, null, b, 'DELETE')).status, 404);
  assert.equal((await send('farmer/crops/' + entry.cropId, null, a, 'DELETE')).status, 200);
  const saved = (await send('diary', null, a)).body.data;
  assert.equal(saved[0].done, 1);
  assert.equal(saved[0].crop_id, null);
  assert.equal(saved[0].crop, 'Wheat');
  assert.equal((await send(path, null, a, 'DELETE')).status, 200);
});
test('Legacy hash, crops and messages import once', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sathi-')),
    file = join(dir, 'db.json');
  t.after(() => rmSync(dir, { recursive: true }));
  const phone = '9000000004';
  const old = {
    name: user.name,
    id: 'old',
    phone,
    passwordHash: await hashPassword(user.password),
    crops: [{ id: 'first', name: 'Rice' }],
  };
  writeFileSync(
    file,
    JSON.stringify({ users: [old], messages: [{ id: 'msg1', message: 'feedback' }] }),
  );
  await importLegacy(file);
  await importLegacy(file);
  assert.equal((await findUserByPhone(phone)).crops.length, 1);
  assert.equal(await db.collection('messages').countDocuments(), 1);
  assert.equal((await send('auth/login', { phone, password: user.password })).status, 200);
});
test('Twilio contract requires consent, binds purpose, prevents replay, throttles repeat sending and fails closed', async (t) => {
  const phone = '9000000005';
  process.env.REQUIRE_SMS = 'true';
  t.after(() => {
    for (const k of keys) delete process.env[k];
  });
  assert.equal((await send('auth/signup', { ...user, phone })).status, 503);
  process.env.TWILIO_ACCOUNT_SID = 'AC' + 'a'.repeat(32);
  process.env.TWILIO_AUTH_TOKEN = 'b'.repeat(32);
  process.env.TWILIO_VERIFY_SERVICE_SID = 'VA' + 'c'.repeat(32);
  const sid = 'VE' + 'd'.repeat(32);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    calls++;
    assert.equal(new URL(url).hostname, 'verify.twilio.com');
    const start = url.endsWith('/Verifications');
    if (start) assert.equal(opts.body.get('To'), '+91' + phone);
    else assert.equal(opts.body.get('VerificationSid'), sid);
    return Response.json({
      status: !start && opts.body.get('Code') === '654321' ? 'approved' : 'pending',
      to: '+91' + phone,
      sid,
    });
  });
  const payload = { phone, purpose: 'signup', consent: true };
  assert.equal((await send('auth/otp/send', { ...payload, consent: false })).status, 400);
  assert.equal((await send('auth/signup', { ...user, phone })).status, 400);
  assert.equal((await send('auth/otp/send', payload)).status, 200);
  assert.equal((await send('auth/otp/send', payload)).status, 429);
  assert.equal(await checkSMS(phone, 'login', '654321'), false);
  assert.equal((await send('auth/signup', { ...user, phone, code: '112233' })).status, 400);
  const r = await send('auth/signup', { ...user, phone, code: '654321' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.verified, true);
  assert.equal(await checkSMS(phone, 'signup', '654321'), false);
  await sendSMS(phone, 'login');
  assert.equal((await send('auth/otp/login', { phone, code: '654321' })).status, 200);
  assert.equal(calls, 5);
});
test('Weather rejects missing readings rather than turning nulls into zeros', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      daily: {
        time: Array(7).fill(indiaToday()),
        weather_code: [0],
        temperature_2m_max: [19],
        temperature_2m_min: [8],
        precipitation_probability_max: [null],
      },
    }),
  );
  await assert.rejects(readForecast(29, 76));
});
test('Price targets persist per user and reject bad inputs', async () => {
  const owner = (await send('auth/login', user)).cookie;
  const payload = { crop: 'Wheat', target: 2375 };
  assert.equal(
    (await send('farmer/watch', { ...payload, target: -200 }, owner, 'PUT')).status,
    400,
  );
  assert.equal((await send('farmer/watch', payload, owner, 'PUT')).status, 200);
  assert.deepEqual((await send('auth/session', null, owner)).body.user.watch, payload);
  const other = (await send('auth/login', { ...user, phone: '9000000003' })).cookie;
  assert.ok(!(await send('auth/session', null, other)).body.user.watch);
  assert.equal((await send('farmer/watch', { crop: null }, owner, 'PUT')).status, 200);
});

test('Username signups work independently of Verify and cannot take over phone accounts', async (t) => {
  process.env.REQUIRE_SMS = 'true';
  t.after(() => {
    delete process.env.REQUIRE_SMS;
  });
  const signup = {
    name: 'Jind farmer',
    username: 'New_Khet1',
    location: user.location,
    password: user.password,
  };
  const calls = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('No external requests expected');
  });
  assert.equal((await send('auth/signup', { ...signup, phone: user.phone })).status, 400);
  assert.equal((await send('auth/signup', { ...signup, username: user.phone })).status, 400);
  assert.equal((await send('auth/signup', { ...signup, username: { $ne: null } })).status, 400);
  assert.equal(
    (await send('auth/otp/send', { username: signup.username, purpose: 'signup', consent: true }))
      .status,
    400,
  );
  const pair = await Promise.all([
    send('auth/signup', signup),
    send('auth/signup', { ...signup, username: 'new_KHET1' }),
  ]);
  assert.deepEqual(pair.map((r) => r.status).sort(), [201, 409]);
  const account = pair.find((r) => r.status === 201);
  const profile = account.body.user;
  assert.equal(profile.username, 'new_khet1');
  assert.equal(profile.verified, false);
  assert.equal(profile.phone, undefined);
  assert.equal(profile.passwordHash, undefined);
  assert.match(account.raw, /Max-Age=2592000/);
  assert.equal((await send('auth/session', null, account.cookie)).body.user.id, profile.id);
  assert.equal((await send('auth/login', { ...signup, password: 'bad' })).status, 401);
  const planting = await send(
    'farmer/crops',
    { name: 'Wheat', area: 2, plantedDate: indiaToday() },
    account.cookie,
  );
  assert.equal(planting.status, 201);
  assert.equal((await send('auth/logout', {}, account.cookie)).status, 200);
  assert.equal((await send('auth/session', null, account.cookie)).body.user, null);
  const login = await send('auth/login', { username: 'NEW_khet1', password: signup.password });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.id, profile.id);
  const farm = (await send('farmer/profile', null, login.cookie)).body.data;
  assert.equal(farm.plantedCrops.length, 1);
  assert.equal(
    (await send('farmer/crops/' + farm.plantedCrops[0].id, null, login.cookie, 'DELETE')).status,
    200,
  );
  const original = await findUserByPhone(user.phone);
  assert.notEqual(original.id, profile.id);
  assert.equal(
    (
      await send(
        'auth/otp/send',
        { phone: user.phone, purpose: 'verify', consent: true },
        login.cookie,
      )
    ).status,
    503,
  );
  assert.equal(calls.mock.callCount(), 0);
});
