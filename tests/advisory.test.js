import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, climate } from '../server/utils/climate.js';
import { createRequire } from 'node:module';
const express = createRequire(new URL('../server/package.json', import.meta.url))('express');
process.env.NODE_ENV = 'test';
const { default: market, normalize } = await import('../server/routes/marketPrices.js');
test('Wheat responds to temperature history', () => {
  const wheat = (t) => compare([{ temperatures: [t] }]).find((r) => r.name === 'Wheat');
  assert.ok(wheat(18).score > wheat(34).score);
});
test('No invented soil measurements', () => {
  const rows = [{ temperatures: [18] }];
  assert.equal(compare(rows).find((r) => r.name === 'Wheat').warnings.length, 0);
  assert.ok(compare(rows, { ph: 2 }).find((r) => r.name === 'Wheat').warnings.length);
});
test('Low water budget flags every crop', () =>
  assert.ok(compare([{ temperatures: [19] }], { water: 20 }).every((c) => c.warnings.length)));
test('Climate uses three complete windows and rejects missing observations', async (t) => {
  let missing = false;
  t.mock.method(globalThis, 'fetch', async (url) => {
    const q = new URL(url).searchParams;
    const time = [];
    for (let d = Date.parse(q.get('start_date')); d <= Date.parse(q.get('end_date')); d += 86400000)
      time.push(new Date(d).toISOString().slice(0, 10));
    return Response.json({
      daily: {
        time,
        temperature_2m_mean: time.map(() => (missing ? null : 20)),
        precipitation_sum: time.map(() => 1),
      },
    });
  });
  const data = await climate(30, 77, 11);
  assert.equal(data.rows.length, 3);
  assert.equal(data.temp, '20.0');
  assert.equal(data.rows[2].rain, 120);
  missing = true;
  await assert.rejects(climate(30, 77, 11));
});
const row = {
  state: 'Haryana',
  market: 'Karnal',
  commodity: 'Wheat',
  grade: 'FAQ',
  arrival_date: '12/11/2025',
  modal_price: '2410',
};
test('Invalid prices and dates discarded', () => {
  assert.equal(normalize({ ...row, modal_price: '0' }), null);
  assert.equal(normalize({ ...row, arrival_date: '31/02/2025' }), null);
});
test('Mandi route has no fabricated fallback, separates grades and caches', async (t) => {
  const app = express();
  app.use('/prices', market);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const request = globalThis.fetch.bind(globalThis),
    base = 'http://127.0.0.1:' + server.address().port + '/prices';
  delete process.env.DATA_GOV_IN_API_KEY;
  assert.equal((await (await request(base)).json()).source, 'no-key');
  assert.equal((await request(base + '?state=Invalid')).status, 400);
  process.env.DATA_GOV_IN_API_KEY = 'mock';
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return Response.json({
      records: [row, { ...row, grade: 'Other' }, { ...row, arrival_date: '11/11/2025' }, row],
    });
  });
  const r = await (await request(base)).json();
  assert.equal(r.data.length, 2);
  assert.equal(r.data[0].history.length, 2);
  await request(base);
  assert.equal(calls, 1);
});
test('Failed refresh retains original timestamp and marks stale', async (t) => {
  const app = express();
  app.use(market);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const request = globalThis.fetch.bind(globalThis),
    base = 'http://127.0.0.1:' + server.address().port + '/?crop=Maize';
  process.env.DATA_GOV_IN_API_KEY = 'mock';
  let offline = false;
  t.mock.method(globalThis, 'fetch', async () => {
    if (offline) throw Error();
    return Response.json({ records: [{ ...row, commodity: 'Maize' }] });
  });
  const first = await (await request(base)).json();
  offline = true;
  t.mock.method(Date, 'now', () => first.checked + 900001);
  const stale = await (await request(base)).json();
  assert.equal(stale.source, 'stale');
  assert.equal(stale.checked, first.checked);
  assert.equal((await (await request(base + '&state=Delhi')).json()).source, 'unavailable');
});
test('Dated mirror records never receive the government API key', async (t) => {
  const { mirror } = await import('../server/utils/marketMirror.js');
  process.env.DATA_GOV_IN_API_KEY = 'private-test-value';
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(new URL(url).hostname, 'raw.githubusercontent.com');
    assert.ok(!JSON.stringify([url, opts]).includes('private-test-value'));
    return Response.json({
      state: 'Haryana',
      districts: {
        Karnal: {
          onion: {
            asOf: '2026-01-12',
            markets: [{ market: 'Karnal', modalPrice: 100 }],
          },
        },
      },
    });
  });
  const r = await mirror('Haryana', 'Onion');
  assert.equal(r.records[0].arrival_date, '2026-01-12');
  assert.equal(r.records[0].modal_price, 100);
});
test('Paging keeps state filter and separates cached responses', async (t) => {
  const app = express();
  app.use(market);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const request = globalThis.fetch.bind(globalThis),
    url = 'http://127.0.0.1:' + server.address().port + '/?state=Haryana&crop=All';
  process.env.DATA_GOV_IN_API_KEY = 'test';
  t.mock.method(globalThis, 'fetch', async (address) => {
    const q = new URL(address).searchParams;
    assert.equal(q.get('filters[state]'), 'Haryana');
    assert.equal(q.has('filters[commodity]'), false);
    const offset = +q.get('offset');
    return Response.json({
      total: 2,
      records: [{ ...row, market: offset ? 'Second' : 'First' }],
    });
  });
  const one = await (await request(url)).json();
  assert.equal(one.next, 1);
  const two = await (await request(url + '&offset=1')).json();
  assert.equal(two.data[0].market, 'Second');
  assert.equal(two.next, null);
});

import { shortlist, districtInfo } from '../server/utils/field.js';
import { nearby } from '../server/utils/nearby.js';
const jind = {
  state: 'Haryana',
  town: 'Jīnd',
  district: 'Jind',
  latitude: 29.31577,
  longitude: 76.31502,
};
test('Jind block measurements stay separate from district estimates and other blocks', () => {
  assert.equal(districtInfo(jind).depth, 19.2);
  assert.equal(districtInfo({ ...jind, block: 'Julana' }).depth, 3.45);
  assert.equal(districtInfo({ ...jind, town: 'Unknown' }).depth, 14.96);
  assert.ok(!districtInfo({ ...jind, state: 'Punjab' }).depth);
});
test('Winter shortlist respects soil and water constraints and hides points', () => {
  const rows = [{ rain: 60, temperatures: [14, 15, 18] }];
  const field = { ...jind, month: 11 };
  const { crops } = shortlist(rows, field, null);
  assert.ok(crops.some((c) => c.name === 'Wheat'));
  assert.ok(!crops.some((c) => c.name === 'Cotton' || Object.hasOwn(c, 'score')));
  assert.equal(shortlist(rows, { ...field, water: 70 }, null).crops.length, 0);
  assert.equal(shortlist(rows, { ...field, ph: 3 }, null).crops.length, 0);
});
test('Known town distances sort first and unlocated markets stay labelled', () => {
  const records = [
    ['Gohana', 'Sonipat'],
    ['Unknown yard', 'Jind'],
    ['Narwana', 'Jind'],
    ['Ambala', 'Ambala'],
    ['Jind', 'Jind'],
  ].map(([town, district]) => ({
    state: 'Haryana',
    market: town + ' APMC, ' + district,
    day: '2026-01-10',
    town,
    district,
  }));
  const { local, other } = nearby(records, jind);
  assert.deepEqual(
    local.map((r) => r.town),
    ['Jind', 'Narwana', 'Gohana', 'Unknown yard'],
  );
  assert.equal(local[1].km, 37);
  assert.equal(local[3].km, null);
  assert.equal(other.length, 1);
});
test('If the wheat request fails the state report cannot mix other crops into wheat', async (t) => {
  const app = express();
  app.use(market);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const real = globalThis.fetch.bind(globalThis);
  process.env.DATA_GOV_IN_API_KEY = 'test';
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (new URL(url).searchParams.has('filters[commodity]'))
      return new Response('', { status: 503 });
    return Response.json({
      records: [
        { ...row, state: 'Punjab', district: 'Patiala', market: 'Patiala APMC' },
        { ...row, state: 'Punjab', commodity: 'Onion' },
      ],
    });
  });
  const r = await (
    await real(
      'http://127.0.0.1:' +
        server.address().port +
        '/?state=Punjab&district=Patiala&crop=Wheat&lat=30.34&lon=76.38&backup=1',
    )
  ).json();
  assert.deepEqual(
    r.local.map((i) => i.crop),
    ['Wheat'],
  );
  assert.equal(r.other.length, 0);
});

test('Forecast explicitly requests seven Indian dates across a UTC date boundary', async (t) => {
  const { readForecast } = await import('../server/utils/forecast.js');
  t.mock.method(Date, 'now', () => Date.parse('2026-12-31T18:31:00Z'));
  let dates;
  const list = (n) => Array(7).fill(n);
  t.mock.method(globalThis, 'fetch', async (url) => {
    const q = new URL(url).searchParams;
    dates = [q.get('start_date'), q.get('end_date')];
    return Response.json({
      current: { time: '2027-01-01T00:00', temperature_2m: 9, weather_code: 0, is_day: 0 },
      daily: {
        time: Array.from({ length: 7 }, (_, i) => '2027-01-0' + (i + 1)),
        temperature_2m_max: list(21),
        temperature_2m_min: list(8),
        weather_code: list(0),
        precipitation_probability_max: list(0),
        wind_speed_10m_max: list(10),
      },
    });
  });
  const result = await readForecast(29.31577, 76.31502);
  assert.deepEqual(dates, ['2027-01-01', '2027-01-07']);
  assert.equal(result.now.temperature, 9);
  assert.equal(result.data[0].date, '2027-01-01');
  assert.equal(result.data[6].date, '2027-01-07');
});
