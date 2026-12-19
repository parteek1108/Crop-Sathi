import { nearby } from '../utils/nearby.js';
import { mirror } from '../utils/marketMirror.js';
import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { databasePath } from '../utils/storage.js';
const router = Router();

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

export const COMMODITY_NAMES = {
  Sorghum: 'Jowar(Sorghum)',
  Wheat: 'Wheat',
  Barley: 'Barley (Jau)',
  Chana: 'Bengal Gram(Gram)(Whole)',
  Rice: 'Rice',
  'Paddy (Dhan)': 'Paddy(Dhan)(Common)',
  Maize: 'Maize',
  Cotton: 'Cotton',
  Soybean: 'Soyabean',
  Groundnut: 'Groundnut',
  Sunflower: 'Sunflower',
  Potato: 'Potato',
  Tomato: 'Tomato',
  Onion: 'Onion',
  Banana: 'Banana',
  Mustard: 'Mustard',
  'Bajra (Pearl Millet)': 'Bajra(Pearl Millet/Cumbu)',
};
const STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttrakhand',
  'West Bengal',
];
const STATE_ALIASES = {
  Uttarakhand: 'Uttrakhand',
  'NCT of Delhi': 'Delhi',
  Orissa: 'Odisha',
};

const db = new DatabaseSync(databasePath('prices.sqlite'));
db.exec(
  'CREATE TABLE IF NOT EXISTS snapshots (query TEXT PRIMARY KEY,checked INTEGER NOT NULL, payload TEXT NOT NULL)',
);
function persist(key, value) {
  db.prepare('INSERT OR REPLACE INTO snapshots VALUES(?,?,?)').run(
    key,
    value.checked,
    JSON.stringify(value),
  );
  db.exec(
    'DELETE FROM snapshots WHERE query IN (SELECT query FROM snapshots ORDER BY checked DESC LIMIT -1 OFFSET 100)',
  );
}
function last(key) {
  const row = db
    .prepare('SELECT payload FROM snapshots WHERE query=? AND checked>?')
    .get(key, Date.now() - 7 * 86400000);
  return row ? JSON.parse(row.payload) : null;
}
db.exec(
  'CREATE TABLE IF NOT EXISTS quotes(series TEXT,day TEXT,price REAL,PRIMARY KEY(series,day))',
);
const save = db.prepare('INSERT OR REPLACE INTO quotes VALUES(?,?,?)');
const recent = db.prepare(
  'SELECT day,price FROM quotes WHERE series=? AND day<=? ORDER BY day DESC LIMIT 14',
);
const cache = new Map(),
  pending = new Map();
const filters = { states: STATES, crops: Object.keys(COMMODITY_NAMES) };
export function normalize(r) {
  if (!r || typeof r !== 'object') return null;
  r = Object.fromEntries(
    Object.entries(r).map(([k, v]) => [
      k.replace(/ /g, '_').toLowerCase(),
      typeof v === 'string' ? v.trim() : v,
    ]),
  );
  if (!['commodity', 'market', 'state'].every((k) => typeof r[k] === 'string')) return null;
  const match = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(r.arrival_date);
  const day = match ? match[3] + '-' + match[2] + '-' + match[1] : r.arrival_date;
  if (
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day ||
    day > new Date(Date.now() + 19800000).toISOString().slice(0, 10)
  )
    return null;
  const price = Number(r.modal_price);
  if (
    !Number.isFinite(price) ||
    (Number(r.min_price) > 0 && price < Number(r.min_price)) ||
    (Number(r.max_price) > 0 && price > Number(r.max_price)) ||
    price <= 0 ||
    (r.district != null && typeof r.district !== 'string') ||
    !r.market ||
    !r.commodity ||
    !r.state
  )
    return null;
  const series = JSON.stringify([r.state, r.district, r.market, r.commodity, r.variety, r.grade]);
  return {
    series,
    day,
    price,
    town: r.market,
    district: r.district,
    market: [r.market, r.district].filter(Boolean).join(', '),
    state: r.state,
    variety: r.variety,
    minPrice: Number(r.min_price) > 0 ? Number(r.min_price) : null,
    maxPrice: Number(r.max_price) > 0 ? Number(r.max_price) : null,
    crop: r.commodity,
    label:
      Object.keys(COMMODITY_NAMES).find(
        (key) => COMMODITY_NAMES[key].toLowerCase() === r.commodity.toLowerCase(),
      ) || r.commodity,
    quality: [r.variety, r.grade].filter(Boolean).join(' · '),
  };
}
async function retrieve(state, crop, offset) {
  const params = new URLSearchParams({
    'api-key': process.env.DATA_GOV_IN_API_KEY,
    format: 'json',
    limit: '500',
    offset: String(offset),
    'filters[state]': STATE_ALIASES[state] || state,
    'filters[commodity]': COMMODITY_NAMES[crop],
  });
  if (state === 'All') params.delete('filters[state]');
  if (crop === 'All') params.delete('filters[commodity]');
  const res = await fetch('https://api.data.gov.in/resource/' + RESOURCE_ID + '?' + params, {
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!res.ok)
    throw Error(
      [401, 403].includes(res.status)
        ? 'credentials'
        : res.status === 429
          ? 'quota'
          : 'unavailable',
    );
  const body = await res.json();
  if (body.error || !Array.isArray(body.records) || String(body.status).toLowerCase() === 'error')
    throw Error(
      /key|authori|forbidden/i.test(String(body.message) + String(body.error))
        ? 'credentials'
        : 'invalid-response',
    );
  const result = processRows(body, state, crop);
  result.limited =
    body.total == null
      ? body.records.length === 500
      : Number(body.total) > offset + body.records.length;
  result.total = Number(body.total) || null;
  result.next = result.limited && body.records.length ? offset + body.records.length : null;
  return result;
}
function processRows(body, state, crop, external = false) {
  const latest = new Map();
  db.exec('BEGIN');
  try {
    for (const r of body.records) {
      const item = normalize(r);
      if (
        !item ||
        (!external &&
          crop !== 'All' &&
          item.crop.toLowerCase() !== COMMODITY_NAMES[crop].toLowerCase()) ||
        (state !== 'All' && itemStateMismatch(item.state, state))
      )
        continue;
      if (external) item.series = 'mirror:' + item.series;
      save.run(item.series, item.day, item.price);
      if (!latest.has(item.series) || latest.get(item.series).day <= item.day)
        latest.set(item.series, item);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  const data = [...latest.values()]
    .map((item) => ({
      ...item,
      history: recent.all(item.series, item.day).reverse(),
    }))
    .sort((a, b) => b.day.localeCompare(a.day) || b.price - a.price);
  return {
    source: external ? 'mirror' : 'agmarknet',
    data,
    checked: external ? body.checked : Date.now(),
    limited: body.total > body.records.length || body.records.length === 500,
  };
}
function itemStateMismatch(actual, expected) {
  return actual.toLowerCase() !== (STATE_ALIASES[expected] || expected).toLowerCase();
}
router.get('/options', (req, res) => res.json(filters));
async function page(state, crop, offset, useBackup) {
  const key = state + '|' + crop + '|' + offset;
  const hit = cache.get(key) || last(key);

  if (!process.env.DATA_GOV_IN_API_KEY && !useBackup)
    return { filters, source: 'no-key', data: [] };
  if (
    hit &&
    hit.source === 'agmarknet' &&
    process.env.DATA_GOV_IN_API_KEY &&
    Date.now() - hit.checked < 900000
  )
    return { filters, ...hit };
  let issue = 'no-key';
  if (process.env.DATA_GOV_IN_API_KEY)
    try {
      if (!pending.has(key))
        pending.set(
          key,
          retrieve(state, crop, offset).finally(() => pending.delete(key)),
        );
      const result = await pending.get(key);
      if (result.data.length) {
        cache.set(key, result);
        persist(key, result);
        if (cache.size > 64) cache.delete(cache.keys().next().value);
        return { filters, ...result };
      }
      cache.delete(key);
      db.prepare('DELETE FROM snapshots WHERE query=?').run(key);
      return { filters, ...result, reason: 'no-reports' };
    } catch (err) {
      issue = ['credentials', 'quota', 'invalid-response'].includes(err.message)
        ? err.message
        : 'unavailable';
    }
  if (useBackup && offset === 0 && state !== 'All') {
    try {
      const backup = processRows(await mirror(state, crop), state, crop, true);
      if (
        backup.data.length &&
        (!hit ||
          backup.data[0].day > hit.data[0].day ||
          (hit.source === 'mirror' && backup.data[0].day === hit.data[0].day))
      ) {
        persist(key, backup);
        return { filters, ...backup, reason: issue };
      }
      if (!hit && !backup.data.length && issue !== 'unavailable')
        return { filters, ...backup, reason: 'no-reports' };
    } catch {
      /* Report the original provider failure below. */
    }
  }
  return {
    filters,
    ...(hit || { data: [] }),
    reason: issue,
    source: hit ? 'stale' : issue === 'no-key' ? 'no-key' : 'unavailable',
  };
}

// A commodity query can fail even when the state report is reachable.
// Reuse its pages and only retain rows matching the exact provider commodity.
async function stateReport(state, crop) {
  const rows = [];
  const deadline = Date.now() + 10000;
  let next = 0,
    checked = Date.now();
  for (let n = 0; n < 10 && Date.now() < deadline; n++) {
    const result = await page(state, 'All', next, false);
    if (result.source !== 'agmarknet') return null;
    checked = Math.min(checked, result.checked);
    rows.push(
      ...result.data.filter(
        (row) => row.crop.toLowerCase() === COMMODITY_NAMES[crop].toLowerCase(),
      ),
    );
    next = result.next;
    if (!next) break;
  }
  if (next && !rows.length) return null;
  return {
    source: 'agmarknet',
    checked,
    data: rows,
    partial: Boolean(next),
    reason: rows.length ? undefined : 'no-reports',
  };
}
router.get('/', async (req, res) => {
  const { state = 'Haryana', crop = 'Wheat', lat, lon, district = '' } = req.query;
  const offset = Number(req.query.offset || 0);
  if (
    (lat != null || lon != null) &&
    (!(Number(lat) >= 6 && Number(lat) <= 38 && Number(lon) >= 68 && Number(lon) <= 98) ||
      state === 'All' ||
      typeof district !== 'string' ||
      district.length > 120)
  )
    return res.status(400).json({ message: 'Choose a town and crop.' });
  if (
    (state !== 'All' && !STATES.includes(state)) ||
    (crop !== 'All' && !filters.crops.includes(crop)) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > 100000
  )
    return res.status(400).json({ message: 'Choose a supported location and crop.' });
  res.set('Cache-Control', 'no-store');
  try {
    const started = Date.now();
    let first = await page(state, crop, offset, req.query.backup === '1');
    if (lat == null && lon == null) return res.json(first);
    if (
      crop !== 'All' &&
      first.source === 'unavailable' &&
      first.reason === 'unavailable' &&
      Date.now() - started < 9000 &&
      offset === 0 &&
      req.query.backup === '1'
    ) {
      first = (await stateReport(state, crop)) || first;
    }
    const records = [...first.data];
    let next = first.source === 'agmarknet' ? first.next : null;
    let partial = !!first.partial || Boolean(first.next && !next);
    for (let i = 1; next && i < 10 && Date.now() - started < 20000; i++) {
      const extra = await page(state, crop, next, false);
      if (extra.source !== 'agmarknet') {
        partial = true;
        break;
      }
      records.push(...extra.data);
      next = extra.next;
    }
    const unique = new Map();
    for (const row of records)
      if (!unique.has(row.series) || unique.get(row.series).day < row.day)
        unique.set(row.series, row);
    const { local, other } = nearby([...unique.values()], {
      latitude: +lat,
      longitude: +lon,
      district,
    });
    return res.json({
      source: first.source,
      reason: first.reason,
      checked: first.checked,
      partial: partial || Boolean(next),
      local,
      other,
    });
  } catch {
    res.status(503).json({ message: 'Prices unavailable. Please retry.' });
  }
});
export const closePrices = () => db.close();
export default router;
