import { Router } from 'express';
import crypto from 'crypto';
import { requireAuth } from '../middleware/requireAuth.js';
import { save, publicUser } from '../utils/store.js';
import { geocodeLocation } from '../utils/geocode.js';
import { cropsList, fertilizerRecommendations } from '../data/fertilizers.js';
import { cropMeta } from '../data/cropMeta.js';
import { cropStages } from '../data/dashboard.js';

const router = Router();
router.use(requireAuth);

const DAY = 86400000;
const STAGE_LABELS = {
  sowing: 'Just planted / Sowing',
  vegetative: 'Vegetative growth',
  flowering: 'Flowering / Fruiting',
  harvest: 'Maturity / Harvest time',
};

function fertilizerStageFor(cropName, stageKey) {
  const entries = fertilizerRecommendations[cropName] || [];
  if (entries.some((e) => e.stage === stageKey)) return stageKey;
  if (stageKey !== 'harvest' && entries.some((e) => e.stage === 'maintenance')) return 'maintenance';
  return null;
}

function enrichCrop(c) {
  const meta = cropMeta[c.name] || { durationDays: 120, icon: '🌱' };
  const planted = new Date(`${c.plantedDate}T00:00:00`);
  const days = Math.max(0, Math.floor((Date.now() - planted.getTime()) / DAY));
  const progress = Math.min(100, Math.round((days / meta.durationDays) * 100));
  const stageKey = progress < 15 ? 'sowing' : progress < 50 ? 'vegetative' : progress < 85 ? 'flowering' : 'harvest';
  const fertStage = fertilizerStageFor(c.name, stageKey);
  const fertilizerNow = fertStage
    ? (fertilizerRecommendations[c.name] || [])
        .filter((e) => e.stage === fertStage)
        .map((e) => ({ name: e.name, application: e.application, quantity: e.quantity, timing: e.timing }))
    : [];
  const harvest = new Date(planted.getTime() + meta.durationDays * DAY);

  return {
    ...c,
    icon: meta.icon,
    daysSincePlanting: days,
    progress,
    stageKey,
    stageLabel: STAGE_LABELS[stageKey],
    expectedHarvest: harvest.toISOString().slice(0, 10),
    daysToHarvest: Math.max(0, Math.ceil((harvest.getTime() - Date.now()) / DAY)),
    fertilizerStage: fertStage,
    fertilizerNow,
    hasGuide: Boolean(cropStages[c.name]),
  };
}

router.get('/profile', (req, res) => {
  const planted = req.user.crops.map(enrichCrop);
  const plantedNames = new Set(planted.map((c) => c.name));
  res.json({
    success: true,
    data: {
      user: publicUser(req.user),
      plantedCrops: planted,
      notPlantedCrops: cropsList.filter((c) => !plantedNames.has(c)),
      cropOptions: cropsList,
      totalKnownCrops: cropsList.length,
      totalPlanted: plantedNames.size,
    },
  });
});

router.post('/crops', (req, res) => {
  const { name, variety = '', area, areaUnit = 'acre', plantedDate } = req.body;
  const areaNum = Number(area);
  const planted = new Date(`${plantedDate}T00:00:00`);

  if (!cropsList.includes(name)) {
    return res.status(400).json({ success: false, message: 'Choose a crop from the list.' });
  }
  if (!(areaNum > 0 && areaNum <= 10000) || !['acre', 'hectare'].includes(areaUnit)) {
    return res.status(400).json({ success: false, message: 'Enter a valid land area.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(plantedDate)) || Number.isNaN(planted.getTime())) {
    return res.status(400).json({ success: false, message: 'Enter a valid planting date.' });
  }
  if (planted.getTime() > Date.now() || Date.now() - planted.getTime() > 730 * DAY) {
    return res.status(400).json({ success: false, message: 'Planting date must be in the past 2 years (not in the future).' });
  }
  if (req.user.crops.length >= 30) {
    return res.status(400).json({ success: false, message: 'Crop limit reached.' });
  }

  const crop = {
    id: crypto.randomUUID(),
    name,
    variety: String(variety).trim().slice(0, 60),
    area: areaNum,
    areaUnit,
    plantedDate,
    addedAt: new Date().toISOString(),
  };
  req.user.crops.push(crop);
  save();
  res.status(201).json({ success: true, data: enrichCrop(crop) });
});

router.delete('/crops/:id', (req, res) => {
  const before = req.user.crops.length;
  req.user.crops = req.user.crops.filter((c) => c.id !== req.params.id);
  if (req.user.crops.length === before) {
    return res.status(404).json({ success: false, message: 'Crop not found.' });
  }
  save();
  res.json({ success: true });
});

router.put('/location', async (req, res) => {
  const location = String(req.body.location || '').trim();
  if (location.length < 2 || location.length > 100) {
    return res.status(400).json({ success: false, message: 'Enter your village / city.' });
  }
  const geo = await geocodeLocation(location);
  Object.assign(req.user, {
    location, resolvedLocation: geo.resolvedLocation, state: geo.state,
    latitude: geo.latitude, longitude: geo.longitude, geocoded: geo.geocoded,
  });
  save();
  res.json({ success: true, data: publicUser(req.user) });
});

export default router;
