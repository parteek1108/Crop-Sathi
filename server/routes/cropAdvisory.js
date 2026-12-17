import { Router } from 'express';
import { soilTypes, weatherConditions, cropRecommendations } from '../data/crops.js';

const router = Router();

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function monthToSeason(month) {
  if (['June', 'July', 'August', 'September', 'October'].includes(month)) return 'Kharif';
  if (['November', 'December', 'January', 'February', 'March'].includes(month)) return 'Rabi';
  if (['April', 'May'].includes(month)) return 'Zaid';
  return null;
}

router.get('/soil-types', (req, res) => {
  res.json({ success: true, data: soilTypes });
});

router.get('/weather-conditions', (req, res) => {
  res.json({ success: true, data: weatherConditions });
});

router.get('/months', (req, res) => {
  res.json({ success: true, data: MONTHS });
});

router.post('/recommend', (req, res) => {
  const { soilType, weatherCondition, month } = req.body;

  if (!soilType || !weatherCondition || !month) {
    return res.status(400).json({
      success: false,
      message: 'soilType, weatherCondition and month are required',
    });
  }

  const allMatches = cropRecommendations[soilType]?.[weatherCondition] || [];
  const season = monthToSeason(month);

  const seasonal = allMatches.filter((c) => c.season === season || c.season === 'Annual');
  const recommendations = seasonal.length > 0 ? seasonal : allMatches;

  res.json({
    success: true,
    soilType,
    weatherCondition,
    month,
    season,
    data: recommendations,
  });
});

export default router;

