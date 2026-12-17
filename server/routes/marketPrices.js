import { Router } from 'express';
import { marketPrices, priceHistory } from '../data/prices.js';

const router = Router();

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

const COMMODITY_NAMES = {
  Wheat: 'Wheat', Rice: 'Rice', 'Paddy (Dhan)': 'Paddy(Dhan)(Common)', Maize: 'Maize', Cotton: 'Cotton',
  Soybean: 'Soyabean', Groundnut: 'Groundnut', Sunflower: 'Sunflower', Potato: 'Potato',
  Tomato: 'Tomato', Onion: 'Onion', Banana: 'Banana', Mustard: 'Mustard', 'Bajra (Pearl Millet)': 'Bajra(Pearl Millet/Cumbu)',
};
const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha',
  'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttrakhand', 'West Bengal',
];
const STATE_ALIASES = { Uttarakhand: 'Uttrakhand', 'NCT of Delhi': 'Delhi', Orissa: 'Odisha' };

const cache = new Map();
const CACHE_MS = 15 * 60 * 1000;

const toIsoDate = (d) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d || '';
};

async function fetchLive(state, crop) {
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (!key) return { skipped: 'no-key' };

  const params = new URLSearchParams({ 'api-key': key, format: 'json', limit: '200' });
  if (state && state !== 'All') params.set('filters[state]', STATE_ALIASES[state] || state);
  if (crop && crop !== 'All') params.set('filters[commodity]', COMMODITY_NAMES[crop] || crop);

  const cacheKey = params.toString().replace(key, 'k');
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) return { records: hit.records };

  try {
    const res = await fetch(`https://api.data.gov.in/resource/${RESOURCE_ID}?${params}`, {
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`data.gov.in responded with ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json.records)) throw new Error(json.message || 'Unexpected response from data.gov.in');

    const records = json.records.map((r, i) => ({
      id: i + 1,
      crop: r.commodity,
      variety: r.variety && r.variety !== 'Other' ? r.variety : '',
      market: [r.market, r.district].filter(Boolean).join(', '),
      state: r.state,
      minPrice: Number(r.min_price) || 0,
      maxPrice: Number(r.max_price) || 0,
      modalPrice: Number(r.modal_price) || 0,
      unit: 'per quintal',
      date: toIsoDate(r.arrival_date),
      trend: 'stable',
      change: '',
      quality: r.grade || '',
    }));
    cache.set(cacheKey, { at: Date.now(), records });
    console.log(`[market] data.gov.in returned ${records.length} records (state=${state}, crop=${crop})`);
    return { records };
  } catch (err) {
    console.error('[market] data.gov.in failed:', err.message);
    if (hit) return { records: hit.records, stale: true };
    return { error: err.message };
  }
}

function simulated() {
  return marketPrices.map((entry) => {
    const j = (Math.random() * 4 - 2) / 100;
    return {
      ...entry,
      minPrice: Math.round(entry.minPrice * (1 + j)),
      maxPrice: Math.round(entry.maxPrice * (1 + j)),
      modalPrice: Math.round(entry.modalPrice * (1 + j)),
      trend: j >= 0 ? 'up' : 'down',
      change: `${j >= 0 ? '+' : ''}${(j * 100).toFixed(1)}%`,
    };
  });
}

function sortRecords(list, sortBy) {
  const by = {
    'price-high': (a, b) => b.modalPrice - a.modalPrice,
    'price-low': (a, b) => a.modalPrice - b.modalPrice,
    market: (a, b) => a.market.localeCompare(b.market),
  }[sortBy] || ((a, b) => a.crop.localeCompare(b.crop));
  return list.sort(by);
}

router.get('/', async (req, res) => {
  const { state = 'All', crop = 'All', sortBy } = req.query;
  const live = await fetchLive(state, crop);

  if (live.records) {
    return res.json({
      success: true,
      source: 'live',
      stale: Boolean(live.stale),
      provider: 'data.gov.in (Agmarknet)',
      data: sortRecords([...live.records], sortBy),
      filters: { states: ['All', ...STATES], crops: ['All', ...Object.keys(COMMODITY_NAMES)] },
      lastUpdated: new Date().toISOString(),
    });
  }

  let result = simulated();
  if (state !== 'All') result = result.filter((p) => p.state === state);
  if (crop !== 'All') result = result.filter((p) => p.crop === crop);
  res.json({
    success: true,
    source: 'simulated',
    reason: live.skipped || live.error,
    data: sortRecords(result, sortBy),
    filters: {
      states: ['All', ...new Set(marketPrices.map((p) => p.state))],
      crops: ['All', ...new Set(marketPrices.map((p) => p.crop))],
    },
    lastUpdated: new Date().toISOString(),
  });
});

router.get('/history/:crop', (req, res) => {
  res.json({ success: true, crop: req.params.crop, data: priceHistory[req.params.crop] || [] });
});

export default router;
