export const DAY = 86400000;
export const indiaToday = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export function isDay(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
