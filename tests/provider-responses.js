// Test-only network boundary for tests/setup-browser.js. Not imported by the main app.
import assert from 'node:assert/strict';
assert.equal(process.env.CROP_SATHI_TEST_ENV, 'yes');
globalThis.fetch = async (url, opts) => {
  const target = new URL(url);
  if (target.hostname === 'api.data.gov.in') {
    assert.equal(target.searchParams.get('api-key'), 'example-key-for-tests');
    return Response.json({ records: [] });
  }
  if (target.hostname === 'oauth.twilio.com') {
    assert.equal(opts.body.get('grant_type'), 'client_credentials');
    assert.equal(opts.body.get('client_id'), 'client-internal-test');
    return Response.json({ token_type: 'Bearer', access_token: 'test', expires_in: 3600 });
  }
  if (target.hostname === 'verify.twilio.com') {
    assert.equal(opts.headers.Authorization, 'Bearer test');
    assert.equal(opts.method, 'GET');
    return Response.json({ sid: 'VA' + '3'.repeat(32) });
  }
  throw Error('Network disabled during test');
};
