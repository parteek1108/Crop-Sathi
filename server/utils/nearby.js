import towns from '../data/towns.json' with { type: 'json' };
export const clean = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\b(district|apmc|grain market|new grain market|mandi|districts)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
const aliases = {
  hissar: 'hisar',
  jhajar: 'jhajjar',
  barauchana: 'uchana',
  shadipurjulana: 'julana',
  jullana: 'julana',
  gurgaon: 'gurugram',
  sonepat: 'sonipat',
  tirawari: 'taraori',
};
const key = (v) => aliases[clean(v)] || clean(v);
const index = new Map();
for (const [state, places] of Object.entries(towns)) {
  for (const [name, district, latitude, longitude] of places) {
    const id = key(state) + '|' + key(name);
    if (!index.has(id)) index.set(id, []);
    index.get(id).push({ name, district, latitude, longitude });
  }
}
export function distance(a, b) {
  const rad = Math.PI / 180;
  const v =
    Math.sin(((a.latitude - b.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((a.longitude - b.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, v)));
}
export function nearby(records, place) {
  const local = [],
    other = [];
  for (const row of records) {
    const [town, dist] = row.market.split(', ');
    const district = row.district || dist;
    const candidates =
      index.get(
        key(row.state === 'Uttrakhand' ? 'Uttarakhand' : row.state) + '|' + key(row.town || town),
      ) || [];
    const match = candidates.filter((p) => key(district) === key(p.district));
    const same = Boolean(key(district) && key(district) === key(place.district));
    const located = match.length === 1 ? match[0] : null;
    const km = located ? Math.round(distance(place, located)) : null;
    const item = { ...row, km, same };
    if (km !== null ? km <= 75 : same) local.push(item);
    else other.push(item);
  }
  const order = (a, b) =>
    (a.km ?? Infinity) - (b.km ?? Infinity) || b.day.localeCompare(a.day) || b.price - a.price;
  return { local: local.sort(order), other: other.sort(order) };
}
