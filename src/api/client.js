const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export const TOKEN_KEY = 'crop-sathi-token';
export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable */ }
};

async function request(path, options = {}, tokenOverride) {
  const token = tokenOverride || getToken();
  const res = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && !tokenOverride && token) window.dispatchEvent(new Event('auth-expired'));
    const err = new Error(json?.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

const post = (path, body, token) =>
  request(path, { method: 'POST', body: JSON.stringify(body) }, token);

export const api = {
  getSoilTypes: () => request('/crop-advisory/soil-types'),
  getWeatherConditions: () => request('/crop-advisory/weather-conditions'),
  getMonths: () => request('/crop-advisory/months'),
  getCropRecommendations: (soilType, weatherCondition, month) =>
    post('/crop-advisory/recommend', { soilType, weatherCondition, month }),

  getFertilizerCrops: () => request('/fertilizers/crops'),
  getFertilizerStages: () => request('/fertilizers/stages'),
  getFertilizerRecommendations: (crop, stage, opts = {}) => {
    const q = new URLSearchParams({ ...(stage ? { stage } : {}), ...opts });
    return request(`/fertilizers/${encodeURIComponent(crop)}?${q}`);
  },

  getMarketPrices: (params = {}) => request(`/market-prices?${new URLSearchParams(params)}`),
  getPriceHistory: (crop) => request(`/market-prices/history/${encodeURIComponent(crop)}`),

  getWeatherForecast: (params = {}) => request(`/weather/forecast?${new URLSearchParams(params)}`),
  getWeatherAlerts: () => request('/weather/alerts'),

  getCropDetails: (cropName) => request(`/dashboard/${encodeURIComponent(cropName)}/details`),

  signup: (payload) => post('/auth/signup', payload),
  login: (payload) => post('/auth/login', payload),
  me: () => request('/auth/me'),

  getFarmerProfile: () => request('/farmer/profile'),
  addCrop: (crop) => post('/farmer/crops', crop),
  deleteCrop: (id) => request(`/farmer/crops/${id}`, { method: 'DELETE' }),
  updateLocation: (location) => request('/farmer/location', { method: 'PUT', body: JSON.stringify({ location }) }),

  submitContact: (payload) => post('/contact', payload),
  getMessages: (adminKey) => request('/contact', { headers: { 'x-admin-key': adminKey } }),
  checkHealth: () => request('/health'),
};
