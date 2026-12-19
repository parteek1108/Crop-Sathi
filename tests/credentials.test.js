import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.NODE_ENV = 'test';
const { checkService, smsMode } = await import('../server/utils/twilio.js');
const { mandiCheck } = await import('../server/utils/checks.js');
const service = 'VA' + '0'.repeat(32);
test('Twilio API key and Account token use independent Basic credentials', async (t) => {
  const key = 'SK' + '1'.repeat(32),
    account = 'AC' + '2'.repeat(32);
  const shared = { TWILIO_VERIFY_SERVICE_SID: service };
  let expected;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, 'https://verify.twilio.com/v2/Services/' + service);
    assert.equal(opts.method, 'GET');
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.headers.Authorization, 'Basic ' + Buffer.from(expected).toString('base64'));
    return Response.json({ sid: service, account_sid: account });
  });
  expected = key + ':test-api-secret';
  await checkService({ ...shared, TWILIO_API_KEY: key, TWILIO_API_SECRET: 'test-api-secret' });
  expected = account + ':test-account-secret';
  await checkService({
    ...shared,
    TWILIO_ACCOUNT_SID: account,
    TWILIO_AUTH_TOKEN: 'test-account-secret',
  });
  assert.equal(smsMode({ ...shared, TWILIO_CLIENT_SECRET: 'test-client-secret' }), 'incomplete');
});
test('Twilio OAuth errors stop verification before sending an SMS', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, 'https://oauth.twilio.com/v2/token');
    return new Response('', { status: 401 });
  });
  await assert.rejects(
    checkService({
      TWILIO_VERIFY_SERVICE_SID: service,
      TWILIO_CLIENT_ID: 'client-for-tests',
      TWILIO_CLIENT_SECRET: 'test-client-secret',
    }),
  );
  assert.equal(mock.mock.callCount(), 1);
});
test('The connection check never treats a fallback as successful government API access', async (t) => {
  const key = 'synthetic-api-key-123';
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(new URL(url).hostname, 'api.data.gov.in');
    return new Response('', { status: 403 });
  });
  await assert.rejects(mandiCheck(key), (e) => !!e.safe && !e.safe.includes(key));
});
test('Mandi connection check accepts government header variants while verifying the state', async (t) => {
  let state = 'Haryana';
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(new URL(url).searchParams.get('filters[state]'), 'Haryana');
    return Response.json({
      records: [
        {
          State: state,
          Commodity: 'Wheat',
          Market: 'Jind',
          'Arrival Date': '01/02/2026',
          'Modal Price': '2500',
        },
      ],
    });
  });
  assert.match(await mandiCheck('synthetic-api-key-123'), /1 for wheat/);
  state = 'Punjab';
  await assert.rejects(mandiCheck('synthetic-api-key-123'));
});
