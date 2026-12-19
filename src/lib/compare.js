export function estimated(row, quantity, trip) {
  if (
    !row ||
    !Number.isFinite(row.price) ||
    row.price <= 0 ||
    !(Number(quantity) > 0 && Number(quantity) <= 100000) ||
    String(trip ?? '').trim() === '' ||
    !(Number(trip) >= 0 && Number(trip) <= 9999999)
  )
    return null;
  return Math.round(row.price * Number(quantity) * 100) - Math.round(Number(trip) * 100);
}
export function comparable(a, b) {
  return (
    a &&
    b &&
    a.crop === b.crop &&
    a.day === b.day &&
    a.quality &&
    a.quality === b.quality &&
    a.market !== b.market
  );
}
export function todaysTarget(feed, crop, target, day) {
  if (!feed || feed.saved || !['agmarknet', 'mirror'].includes(feed.source)) return {};
  const rows = feed.local.filter((r) => r.day === day && (r.label || r.crop) === crop);
  return { reported: rows.length > 0, hit: rows.find((r) => r.price >= target) };
}
