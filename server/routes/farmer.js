import { Router } from 'express';
import crypto from 'crypto';
import { requireAuth } from '../middleware/requireAuth.js';
import { addCrop, deleteCrop, updateProfile, publicUser } from '../utils/store.js';
import { geocodeLocation } from '../utils/geocode.js';
import { cropsList, fertilizerRecommendations } from '../data/fertilizers.js';
import { cropMeta } from '../data/cropMeta.js';
import { cropStages } from '../data/dashboard.js';

import { COMMODITY_NAMES } from './marketPrices.js';
const router = Router();
router.use(requireAuth);

import { isDay, indiaToday, DAY } from '../utils/dates.js';
const STAGE_LABELS = {
  sowing: 'Just planted / Sowing',
  vegetative: 'Vegetative growth',
  flowering: 'Flowering / Fruiting',
  harvest: 'Maturity / Harvest time',
};

function fertilizerStageFor(cropName, stageKey) {
  const entries = fertilizerRecommendations[cropName] || [];
  if (entries.some((e) => e.stage === stageKey)) return stageKey;
  if (stageKey !== 'harvest' && entries.some((e) => e.stage === 'maintenance'))
    return 'maintenance';
  return null;
}

function enrichCrop(c) {
  const meta = cropMeta[c.name];
  if (!meta)
    return {
      ...c,
      daysSincePlanting: Math.floor((Date.parse(indiaToday()) - Date.parse(c.plantedDate)) / DAY),
      hasGuide: Boolean(cropStages[c.name]),
    };
  const planted = new Date(c.plantedDate);
  const days = Math.max(0, Math.floor((Date.parse(indiaToday()) - planted.getTime()) / DAY));
  const progress = Math.min(100, Math.round((days / meta.durationDays) * 100));
  const stageKey =
    progress < 15
      ? 'sowing'
      : progress < 50
        ? 'vegetative'
        : progress < 85
          ? 'flowering'
          : 'harvest';
  const fertStage = fertilizerStageFor(c.name, stageKey);
  const fertilizerNow = fertStage
    ? (fertilizerRecommendations[c.name] || [])
        .filter((e) => e.stage === fertStage)
        .map((e) => ({
          name: e.name,
          application: e.application,
          quantity: e.quantity,
          timing: e.timing,
        }))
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
    daysToHarvest: Math.max(0, Math.ceil((harvest.getTime() - Date.parse(indiaToday())) / DAY)),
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

router.post('/crops', async (req, res) => {
  const { name, variety = '', area, areaUnit = 'acre', plantedDate } = req.body;
  const areaNum = Number(area);
  const planted = new Date(plantedDate);

  if (!cropsList.includes(name)) {
    return res.status(400).json({ success: false, message: 'Choose a crop from the list.' });
  }
  if (!(areaNum > 0 && areaNum <= 10000) || !['acre', 'hectare'].includes(areaUnit)) {
    return res.status(400).json({ success: false, message: 'Enter a valid land area.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(plantedDate)) || !isDay(plantedDate)) {
    return res.status(400).json({ success: false, message: 'Enter a valid planting date.' });
  }
  if (
    planted.getTime() > Date.parse(indiaToday()) ||
    Date.parse(indiaToday()) - planted.getTime() > 730 * DAY
  ) {
    return res.status(400).json({
      success: false,
      message: 'Planting date must be in the past 2 years (not in the future).',
    });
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
  if (!(await addCrop(req.user.id, crop)))
    return res.status(409).json({ message: 'Crop limit reached.' });
  res.status(201).json({ success: true, data: enrichCrop(crop) });
});

router.delete('/crops/:id', async (req, res) => {
  if (!(await deleteCrop(req.user.id, req.params.id))) {
    return res.status(404).json({ success: false, message: 'Crop not found.' });
  }
  res.json({ success: true });
});

router.put('/location', async (req, res) => {
  const location = String(req.body.location || '').trim();
  if (location.length < 2 || location.length > 100) {
    return res.status(400).json({ success: false, message: 'Enter your village / city.' });
  }
  const geo = await geocodeLocation(location);
  if (!geo.geocoded)
    return res.status(400).json({ message: 'Include the state or choose a nearby town.' });
  const user = await updateProfile(req.user, {
    district: geo.district,
    location,
    resolvedLocation: geo.resolvedLocation,
    state: geo.state,
    latitude: geo.latitude,
    longitude: geo.longitude,
    geocoded: geo.geocoded,
  });
  res.json({ success: true, data: publicUser(user) });
});

router.put('/watch', async (req, res) => {
  const { crop, target } = req.body;
  if (
    crop !== null &&
    (!req.user.geocoded ||
      typeof crop !== 'string' ||
      !Object.hasOwn(COMMODITY_NAMES, crop) ||
      !Number.isInteger(target) ||
      target < 1 ||
      target > 999999)
  )
    return res.status(400).json({ message: 'Choose a crop and a whole-rupee target.' });
  const user = await updateProfile(req.user, { watch: crop === null ? null : { crop, target } });
  res.json({ data: publicUser(user) });
});
export default router;
