// Public, dated AGMARKNET observations. Never forward credentials to the mirror.
const slug = { Delhi: 'delhi', Uttrakhand: 'uttarakhand' };
const names = {
  wheat: 'Wheat',
  mustard: 'Mustard',
  potato: 'Potato',
  onion: 'Onion',
  maize: 'Maize',
  paddy: 'Paddy (Dhan)',
  bajra: 'Bajra (Pearl Millet)',
  soybean: 'Soybean',
  chana: 'Chana',
};
const cache = new Map();
export async function mirror(state, crop) {
  if (state === 'All') throw Error('Select a state');
  const path = slug[state] || state.toLowerCase().replaceAll(' ', '-');
  const url =
    'https://raw.githubusercontent.com/rana06man-gif/kisan-setu-mandi-data/HEAD/data/states/' +
    path +
    '.json';
  let entry = cache.get(state);
  if (!entry || Date.now() - entry.checked >= 900000) {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    if (!res.ok) throw Error('Mirror unavailable');
    const body = await res.json();
    if (!body.state || body.state.toLowerCase().replaceAll(' ', '-') !== path)
      throw Error('Unexpected response');
    const records = [];
    for (const [district, crops] of Object.entries(body.districts || {})) {
      for (const [code, quote] of Object.entries(crops)) {
        if (!Object.hasOwn(names, code)) continue;
        for (const m of quote.markets || []) {
          if (typeof m.market !== 'string' || typeof quote.asOf !== 'string') continue;
          records.push({
            state,
            district,
            market: m.market,
            commodity: names[code],
            arrival_date: quote.asOf,
            variety: typeof m.variety === 'string' ? m.variety : '',
            modal_price: m.modalPrice,
            min_price: m.minPrice,
            max_price: m.maxPrice,
          });
        }
      }
    }
    entry = { checked: Date.now(), records };
    cache.set(state, entry);
  }
  return {
    ...entry,
    records: entry.records.filter((r) => crop === 'All' || crop === r.commodity),
  };
}
