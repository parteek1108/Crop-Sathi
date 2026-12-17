import { Router } from 'express';
import { weatherData as fallbackForecast, weatherAlerts } from '../data/weather.js';
import { fetchForecast, DEFAULT_LOCATION } from '../utils/forecast.js';

const router = Router();

router.get('/forecast', async (req, res) => {
  const lat = parseFloat(req.query.lat) || DEFAULT_LOCATION.latitude;
  const lon = parseFloat(req.query.lon) || DEFAULT_LOCATION.longitude;
  const locationName = req.query.location || DEFAULT_LOCATION.name;

  try {
    const days = await fetchForecast(lat, lon, locationName);
    res.json({ success: true, source: 'live', provider: 'Open-Meteo', data: days });
  } catch (err) {
    console.error('Open-Meteo fetch failed, serving fallback data:', err.message);
    res.json({ success: true, source: 'fallback', data: fallbackForecast });
  }
});

router.get('/alerts', (req, res) => {
  res.json({ success: true, data: weatherAlerts });
});

export default router;
