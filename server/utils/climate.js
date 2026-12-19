// FAO EcoCrop ID, [optimal min/max, absolute min/max] for temperature and pH,
// indicative water use (FAO Irrigation Water Management manual 3), preferred textures.
export const profiles = [
  ['Wheat', 2114, [15, 23, 5, 27], [6, 7, 5.5, 8.5], [450, 650], ['Medium']],
  ['Barley', 1232, [15, 20, 2, 40], [6.5, 7.5, 6, 8], [450, 650], ['Medium']],
  ['Maize', 2175, [18, 33, 10, 47], [5, 7, 4.5, 8.5], [500, 800], []],
  ['Sorghum', 48747, [22, 35, 8, 40], [5.5, 7.5, 5, 8], [450, 650], ['Medium', 'Heavy']],
  ['Cotton', 1160, [22, 36, 15, 42], [6, 7.5, 5, 9.5], [700, 1300], ['Heavy', 'Medium']],
  ['Soybean', 1150, [20, 33, 10, 38], [5.5, 6.5, 4.5, 8.4], [450, 700], ['Medium']],
  ['Groundnut', 2199, [22, 32, 10, 45], [5.5, 6.5, 4.5, 8.5], [500, 700], ['Medium']],
  ['Sunflower', 1191, [17, 34, 5, 45], [6, 7.5, 5.5, 8], [600, 1000], ['Medium', 'Light']],
];
export const valid = (x, min = 0, max = 1000000) =>
  (typeof x === 'number' || (typeof x === 'string' && x.trim() !== '')) &&
  Number.isFinite(+x) &&
  +x >= min &&
  +x <= max;
function fit(x, [lo, hi, min, max]) {
  return Math.max(0, Math.min(1, (x - min) / (lo - min), (max - x) / (max - hi)));
}
export async function climate(lat, lon, month) {
  if (!valid(lat, -90, 90) || !valid(lon, -180, 180) || !valid(month, 1, 12))
    throw Error('Check coordinates');
  const day = 86400000;
  let year = new Date().getUTCFullYear();
  while (Date.UTC(year, month - 1, 1) + 130 * day > Date.now()) year--;
  const start = (y) => new Date(Date.UTC(y, month - 1, 1)).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    start_date: start(year - 2),
    end_date: new Date(Date.UTC(year, month - 1, 1) + 119 * day).toISOString().slice(0, 10),
    daily: 'temperature_2m_mean,precipitation_sum',
    timezone: 'Asia/Kolkata',
  });
  const res = await fetch('https://archive-api.open-meteo.com/v1/archive?' + params, {
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) throw Error();
  const { daily } = await res.json();
  const rows = [year - 2, year - 1, year].map((y) => {
    const i = daily.time.indexOf(start(y));
    function sum(key) {
      const data = daily[key].slice(i, i + 120);
      if (i < 0 || data.length !== 120 || !data.every(Number.isFinite)) throw Error();
      return data.reduce((a, b) => a + b, 0);
    }
    return {
      year: y,
      temperatures: daily.temperature_2m_mean.slice(i, i + 120),
      temp: sum('temperature_2m_mean') / 120,
      rain: sum('precipitation_sum'),
    };
  });
  return { temp: (rows.reduce((a, b) => a + b.temp, 0) / 3).toFixed(1), rows };
}

// Weight only the factors supplied. Daily fit avoids hiding very hot or cold days behind the mean.
export function compare(rows, { ph, texture, water } = {}) {
  const temperatures = rows.flatMap((r) => r.temperatures);
  if (!temperatures.length) throw Error('Missing temperature history');
  return profiles
    .map(([name, id, t, p, w, textures]) => {
      const heat = temperatures.reduce((sum, x) => sum + fit(x, t), 0) / temperatures.length;
      const ideal = Math.round(
        (100 * temperatures.filter((x) => x >= t[0] && x <= t[1]).length) / temperatures.length,
      );
      const warnings = [];
      let points = heat * 60,
        weights = 60;
      if (heat === 0) warnings.push('Outside temperature limits');
      if (valid(ph, 0, 14)) {
        const soil = fit(ph, p);
        if (!soil) warnings.push('Outside soil pH limits');
        points += soil * 20;
        weights += 20;
      }
      if (texture && textures.length) {
        weights += 5;
        if (textures.includes(texture)) points += 5;
        else warnings.push('Check soil texture');
      }
      if (valid(water, 0, 5000)) {
        weights += 15;
        points += 15 * Math.min(1, water / w[1]);
        if (water < w[0]) warnings.push('Below minimum water requirement');
      }
      return {
        name,
        id,
        ideal,
        temperature: t.slice(0, 2),
        ph: p.slice(0, 2),
        water: w,
        warnings,
        score: Math.round((100 * points) / weights),
      };
    })
    .sort((a, b) => Boolean(a.warnings.length) - Boolean(b.warnings.length) || b.score - a.score);
}
