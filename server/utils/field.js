import blocks from '../data/groundwater.json' with { type: 'json' };
import { clean } from './nearby.js';
import { compare, valid } from './climate.js';
import { fetchForecast } from './forecast.js';
const levels = {
  alewa: 31.19,
  julana: 3.45,
  narwana: 6,
  pillukhera: 5.4,
  safidon: 15.65,
  uchana: 15.39,
  ujhana: 23.41,
  jind: 19.2,
};
const months = {
  Barley: [10, 11],
  Wheat: [10, 11, 12],
  Sunflower: [1, 2, 3],
  Cotton: [4, 5],
  Maize: [2, 3, 6, 7],
  Sorghum: [6, 7],
  Soybean: [6, 7],
  Groundnut: [5, 6, 7],
};
export function districtInfo({ state, district, town, block }) {
  if (clean(state) !== 'haryana') return {};
  const choices = blocks.filter((r) => clean(r[0]) === clean(district));
  const row =
    block === 'district' ? undefined : choices.find((r) => clean(r[1]) === clean(block || town));
  const jind = clean(district) === 'jind';
  return {
    blocks: choices.map((r) => r[1]),
    block: row?.[1],
    risk: row?.[2],
    depth: jind ? (row ? levels[clean(row[1])] : 14.96) : null,
    soil: jind ? 'Sandy loam to loam' : null,
  };
}
export async function outlook(latitude, longitude) {
  try {
    const days = await fetchForecast(latitude, longitude, 'Farm');
    const highs = days.slice(0, 3).map((d) => d.temperature.max);
    const lows = days.slice(0, 3).map((d) => d.temperature.min);
    return {
      high: Math.max(...highs),
      low: Math.min(...lows),
      rain: Math.max(...days.slice(0, 3).map((d) => d.precipitation)),
    };
  } catch {
    return null;
  }
}
export function shortlist(rows, field, weather) {
  const region = districtInfo(field);
  const haryana = clean(field.state) === 'haryana';
  const dry = region.risk && /over|critical/i.test(region.risk);
  const rainfall = Math.round(rows.reduce((s, r) => s + r.rain, 0) / rows.length);
  const candidates = compare(rows, field);
  const current =
    Number(
      new Date().toLocaleString('en-US', {
        timeZone: 'Asia/Kolkata',
        month: 'numeric',
      }),
    ) === field.month;
  const crops = [];
  for (const item of candidates) {
    const { name, water, temperature } = item;
    if (haryana && !months[name].includes(field.month)) continue;
    if (item.warnings.some((x) => !x.includes('texture')) || item.score < 55) continue;
    const explicit = valid(field.water, 0, 5000);
    const gap = Math.max(0, water[0] - rainfall);
    const textureFit =
      region.soil &&
      !field.texture &&
      ['Wheat', 'Barley', 'Groundnut', 'Soybean', 'Sunflower'].includes(name);
    const hot = current && weather && weather.high > temperature[1] + 5;
    const cold = current && weather && weather.low < temperature[0] - 10;
    // Groundwater stress changes the preference for water demand, never the measured field supply.
    const demand = explicit
      ? 0
      : Math.min(1, gap / 700) * (dry ? 30 : 13) * (1 + Math.min(0.35, (region.depth || 0) / 100));
    const priority =
      item.score -
      demand +
      (textureFit ? 4 : 0) -
      (hot || cold ? 6 : 0) -
      (item.warnings.length ? 7 : 0);
    const reason = item.warnings.length
      ? 'Confirm soil texture before sowing'
      : textureFit
        ? 'Fits the district’s loam range'
        : item.ideal >= 60
          ? 'Seasonal temperatures suit this crop'
          : 'Check the variety for local temperatures';
    const caution = hot
      ? 'Hot spell ahead · check sowing date'
      : cold
        ? 'Cold nights ahead · check sowing date'
        : explicit
          ? 'Meets the water amount you entered'
          : gap > 0
            ? 'Confirm irrigation before sowing'
            : 'Check usable rainfall and drainage';
    crops.push({ ...item, priority, reason, caution });
  }
  return {
    region,
    rainfall,
    weather,
    crops: crops
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 3)
      .map((c) => ({
        name: c.name,
        reason: c.reason,
        caution: c.caution,
        water: c.water,
        temperature: c.temperature,
      })),
  };
}
