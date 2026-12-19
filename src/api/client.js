import { readForecast, buildTimingAdvice, threeDayOutlook } from '../../shared/weather.js';

async function request(path, options = {}) {
  const res = await fetch('/api' + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    signal: AbortSignal.timeout(40000),
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    if (res.status === 401 && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event('auth-expired'));
    const err = new Error(json?.message || 'The server could not complete this request.');
    err.status = res.status;
    throw err;
  }
  return json;
}
const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) });
// Keep the same date/range checks on both paths. No credentials, API keys or
// account data are passed to Open-Meteo. Never retry a write or a text message.
export async function weatherForecast({ lat, lon }) {
  try {
    const result = await request('/weather/forecast?' + new URLSearchParams({ lat, lon }), {
      signal: AbortSignal.timeout(5500),
    });
    if (result.success && result.data?.length === 7) return result;
  } catch (error) {
    if (error.status >= 400 && error.status < 500 && error.status !== 429) throw error;
  }
  const result = await readForecast(lat, lon);
  return { success: true, source: 'live', provider: 'Open-Meteo', ...result };
}

export const api = {
  places: (location) => post('/crop-advisory/places', { location }),
  recommend: async (input) => {
    const result = await post('/crop-advisory/recommend', input);
    if (!result.weather) {
      const direct = await readForecast(input.latitude, input.longitude).catch(() => null);
      if (direct) result.weather = threeDayOutlook(direct.data);
    }
    return result;
  },

  getFertilizerCrops: () => request('/fertilizers/crops'),
  getFertilizerStages: () => request('/fertilizers/stages'),
  getFertilizerRecommendations: async (crop, stage, opts = {}) => {
    const q = new URLSearchParams({ ...(stage ? { stage } : {}), ...opts });
    const result = await request(`/fertilizers/${encodeURIComponent(crop)}?${q}`);
    if (result.timing?.status === 'unknown') {
      const direct = await readForecast(opts.lat, opts.lon).catch(() => null);
      if (direct) result.timing = buildTimingAdvice(direct.data);
    }
    return result;
  },

  marketOptions: () => request('/market-prices/options'),
  getMarketPrices: (params = {}) => request(`/market-prices?${new URLSearchParams(params)}`),

  getWeatherForecast: weatherForecast,

  getCropDetails: (cropName) => request(`/dashboard/${encodeURIComponent(cropName)}/details`),

  signup: (payload) => post('/auth/signup', payload),
  login: (payload) => post('/auth/login', payload),
  session: () => request('/auth/session'),
  logout: () => post('/auth/logout', {}),
  sendOTP: (phone, purpose) => post('/auth/otp/send', { phone, purpose, consent: true }),
  loginOTP: (payload) => post('/auth/otp/login', payload),
  verifyOTP: (payload) => post('/auth/otp/verify', payload),
  entries: () => request('/diary'),
  record: (payload) => post('/diary', payload),
  toggle: (id, done) =>
    request('/diary/' + id, { method: 'PATCH', body: JSON.stringify({ done }) }),
  remove: (id) => request('/diary/' + id, { method: 'DELETE' }),

  getFarmerProfile: () => request('/farmer/profile'),
  addCrop: (crop) => post('/farmer/crops', crop),
  deleteCrop: (id) => request(`/farmer/crops/${id}`, { method: 'DELETE' }),
  updateLocation: (location) =>
    request('/farmer/location', { method: 'PUT', body: JSON.stringify({ location }) }),

  setWatch: (crop, target) =>
    request('/farmer/watch', { method: 'PUT', body: JSON.stringify({ crop, target }) }),
  submitContact: (payload) => post('/contact', payload),
  getMessages: (adminKey) => request('/contact', { headers: { 'x-admin-key': adminKey } }),
  checkHealth: () => request('/health'),
};
