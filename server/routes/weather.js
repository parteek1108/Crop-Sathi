import { Router } from 'express';
import { readForecast } from '../utils/forecast.js';
const router = Router();
router.get('/forecast', async (req, res) => {
  const lat = Number(req.query.lat),
    lon = Number(req.query.lon);
  if (!(lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98))
    return res.status(400).json({ message: 'Check your location.' });
  try {
    res.json({
      success: true,
      source: 'live',
      provider: 'Open-Meteo',
      ...(await readForecast(lat, lon)),
    });
  } catch {
    res.status(503).json({
      success: false,
      source: 'unavailable',
      message: 'Forecast unavailable. Try again.',
      data: [],
    });
  }
});
export default router;
