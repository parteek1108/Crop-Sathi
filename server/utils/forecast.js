import { readForecast as provider } from '../../shared/weather.js';

// A shared host may temporarily lose access to the provider. Suppress repeated
// upstream requests on throttling, without caching failed forecasts as data.
let retryAfter = 0;
export async function readForecast(lat, lon) {
  if (Date.now() < retryAfter) throw Error('Provider busy');
  try {
    return await provider(lat, lon);
  } catch (e) {
    if (e.status === 429) retryAfter = Date.now() + 60_000;
    console.warn('Forecast request failed', e.status || e.cause?.code || e.name);
    throw e;
  }
}

export async function fetchForecast(lat, lon, location) {
  const result = await readForecast(lat, lon);
  return result.data.map((d) => ({ ...d, location }));
}
