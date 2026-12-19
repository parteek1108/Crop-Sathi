import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../src/api/client.js';
import { verifyRequest, smsFailure } from '../server/utils/twilio.js';

test('A 503 on the host still gives seven real provider days and shares them across tools', async (t) => {
  const today = '2026-12-19';
  t.mock.method(Date, 'now', () => Date.parse(today + 'T13:00:00Z'));
  const days = Array.from({ length: 7 }, (_, i) => '2026-12-' + (19 + i));
  const series = (n) => days.map(() => n);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (url.startsWith('/api/weather/'))
      return Response.json({ source: 'unavailable' }, { status: 503 });
    if (url.startsWith('/api/fertilizers/'))
      return Response.json({ timing: { status: 'unknown' } });
    if (url.startsWith('/api/crop-advisory/')) return Response.json({ weather: null });
    calls++;
    const request = new URL(url);
    assert.equal(request.origin, 'https://api.open-meteo.com');
    assert.equal(request.searchParams.get('start_date'), today);
    assert.equal(request.searchParams.get('longitude'), '76.31502');
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.referrerPolicy, 'no-referrer');
    assert.ok(!opts.body && !opts.headers);
    return Response.json({
      current: { time: today + 'T18:30', temperature_2m: 15.3, weather_code: 3, is_day: 0 },
      daily: {
        time: days,
        weather_code: series(3),
        temperature_2m_max: series(19),
        temperature_2m_min: series(6),
        precipitation_probability_max: series(80),
        wind_speed_10m_max: series(6),
      },
    });
  });
  const coords = { lat: 29.31577, lon: 76.31502 };
  const result = await api.getWeatherForecast(coords);
  assert.deepEqual(
    result.data.map((d) => d.date),
    days,
  );
  assert.equal(result.now.temperature, 15);
  assert.equal(
    (await api.getFertilizerRecommendations('Wheat', undefined, coords)).timing.status,
    'wait',
  );
  assert.deepEqual((await api.recommend({ latitude: coords.lat, longitude: coords.lon })).weather, {
    high: 19,
    low: 6,
    rain: 80,
  });
  assert.equal(calls, 1);
});
test('No weather is invented if both requests fail and bad coordinates are not forwarded', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async (url) =>
    Response.json({}, { status: url.startsWith('/') ? 503 : 429 }),
  );
  await assert.rejects(api.getWeatherForecast({ lat: 28, lon: 76 }));
  await assert.rejects(api.getWeatherForecast({ lat: 900, lon: 76 }));
  assert.equal(mock.mock.callCount(), 3);
});
test('The SMS failure reason is safe and only one send request is made', async (t) => {
  const env = {
    TWILIO_VERIFY_SERVICE_SID: 'VA' + '1'.repeat(32),
    TWILIO_API_KEY: 'SK' + '2'.repeat(32),
    TWILIO_API_SECRET: 'fixture-test-secret',
  };
  let code;
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ code, message: 'private recipient detail' }, { status: 400 }),
  );
  for (const [value, reason] of [
    [21608, 'sms_trial'],
    [60238, 'sms_blocked'],
    [60203, 'sms_limit'],
    [20003, 'sms_config'],
    [99999, 'sms_unavailable'],
  ]) {
    code = value;
    await assert.rejects(verifyRequest('Verifications', { Channel: 'sms' }, env), (err) => {
      assert.equal(smsFailure(err), reason);
      assert.doesNotMatch(JSON.stringify(err) + err.message, /recipient|secret/);
      return true;
    });
  }
  assert.equal(mock.mock.callCount(), 5);
});
