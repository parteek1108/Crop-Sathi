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
export const api = {
  places: (location) => post('/crop-advisory/places', { location }),
  recommend: (input) => post('/crop-advisory/recommend', input),

  getFertilizerCrops: () => request('/fertilizers/crops'),
  getFertilizerStages: () => request('/fertilizers/stages'),
  getFertilizerRecommendations: (crop, stage, opts = {}) => {
    const q = new URLSearchParams({ ...(stage ? { stage } : {}), ...opts });
    return request(`/fertilizers/${encodeURIComponent(crop)}?${q}`);
  },

  marketOptions: () => request('/market-prices/options'),
  getMarketPrices: (params = {}) => request(`/market-prices?${new URLSearchParams(params)}`),

  getWeatherForecast: (params = {}) => request(`/weather/forecast?${new URLSearchParams(params)}`),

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
