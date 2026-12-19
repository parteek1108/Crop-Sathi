import { Router } from 'express';
import { cropsList, fertilizerRecommendations } from '../data/fertilizers.js';
import { buildDoseRecommendations } from '../data/cropDoses.js';
import { fetchForecast } from '../utils/forecast.js';

const router = Router();

export const CROP_STAGES = [
  { value: 'sowing', label: 'Just Planted / Sowing' },
  { value: 'vegetative', label: 'Vegetative / Mid-Growth' },
  { value: 'flowering', label: 'Flowering / Fruiting' },
  { value: 'maintenance', label: 'Ongoing Maintenance' },
];

const ACRE_IN_HECTARES = 0.404686;
const perHectare = (q) => {
  const m = /(\d+(?:\.\d+)?)\s*kg\s*\/\s*hectare/i.exec(q || '');
  return m ? parseFloat(m[1]) : null;
};

function buildTimingAdvice(days) {
  const soon = days.slice(0, 2);
  const worst = soon.reduce((a, b) => (b.precipitation > a.precipitation ? b : a), soon[0]);
  const windy = soon.find((d) => d.windSpeed >= 30);
  const outlook = days.slice(0, 3).map((d) => ({
    day: d.day,
    condition: d.condition,
    icon: d.icon,
    precipitation: d.precipitation,
    windSpeed: d.windSpeed,
  }));

  if (worst.precipitation >= 70) {
    return {
      status: 'wait',
      outlook,
      message: `Rain is likely ${worst.day.toLowerCase()} (${worst.precipitation}% chance). Check rainfall amounts and field conditions locally before application.`,
    };
  }
  if (worst.precipitation >= 40) {
    return {
      status: 'caution',
      outlook,
      message: `Some rain is possible ${worst.day.toLowerCase()} (${worst.precipitation}% chance). Light rain helps fertiliser dissolve into the soil, but heavy rain wastes it - apply only if you can mix it into the soil, otherwise wait a day.`,
    };
  }
  if (windy) {
    return {
      status: 'caution',
      outlook,
      message: `Strong wind expected ${windy.day.toLowerCase()} (${windy.windSpeed} km/h). Broadcasting or spraying will drift - choose a calm morning or evening.`,
    };
  }
  return {
    status: 'ok',
    outlook,
    message:
      'Weather looks suitable for applying fertiliser over the next 2 days (low rain chance, light wind).',
  };
}

router.get('/crops', (req, res) => {
  res.json({ success: true, data: cropsList });
});

router.get('/stages', (req, res) => {
  res.json({ success: true, data: CROP_STAGES });
});

router.get('/:crop', async (req, res) => {
  const { crop } = req.params;
  const { stage, area, unit, lat, lon, location } = req.query;

  if (!cropsList.includes(crop)) return res.status(400).json({ message: 'Unknown crop' });
  const all = fertilizerRecommendations[crop] || buildDoseRecommendations(crop) || [];
  const filtered = stage ? all.filter((f) => f.stage === stage) : all;

  if (
    (stage && !CROP_STAGES.some((s) => s.value === stage)) ||
    (area != null &&
      (!(Number(area) > 0 && Number(area) <= 10000) || !['acre', 'hectare'].includes(unit)))
  )
    return res.status(400).json({ message: 'Check the stage and area.' });
  const areaNum = Number(area);
  const hectares = areaNum > 0 ? areaNum * (unit === 'acre' ? ACRE_IN_HECTARES : 1) : null;

  const data = filtered.map((f) => {
    const perHa = perHectare(f.quantity);
    return { ...f, totalKg: hectares && perHa ? Math.round(perHa * hectares * 10) / 10 : null };
  });

  let timing = null;
  if (lat && lon) {
    try {
      timing = buildTimingAdvice(await fetchForecast(parseFloat(lat), parseFloat(lon), location));
    } catch {
      timing = {
        status: 'unknown',
        outlook: [],
        message: 'Live weather could not be loaded right now, so no timing check was done.',
      };
    }
  }

  res.json({
    success: true,
    crop,
    stage: stage || null,
    area: hectares
      ? {
          value: areaNum,
          unit: unit === 'acre' ? 'acre' : 'hectare',
          hectares: Math.round(hectares * 100) / 100,
        }
      : null,
    timing,
    data,
  });
});

export default router;
