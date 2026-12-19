import { shortlist, outlook } from '../utils/field.js';
import { clean } from '../utils/nearby.js';
import { Router } from 'express';
import { findPlaces } from '../utils/geocode.js';
import { climate, valid } from '../utils/climate.js';
const router = Router();
const cache = new Map();
router.post('/places', async (req, res) => {
  const name = String(req.body?.location || '').trim();
  if (name.length < 2 || name.length > 100)
    return res.status(400).json({ message: 'Enter a town or village in India.' });
  try {
    const places = await findPlaces(name);
    const exact = places.filter(
      (p) => clean(p.resolvedLocation.split(',')[0]) === clean(name.split(',')[0]),
    );
    res.json({ places: exact.length ? exact : places });
  } catch {
    res.status(503).json({ message: 'Location search unavailable. Please retry.' });
  }
});
router.post('/recommend', async (req, res) => {
  const { latitude, longitude, month, ph, texture, water } = req.body || {};
  if (
    !valid(latitude, 6, 38) ||
    !valid(longitude, 68, 98) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    (ph != null && ph !== '' && !valid(ph, 0, 14)) ||
    (water != null && water !== '' && !valid(water, 0, 5000)) ||
    (texture && !['Heavy', 'Medium', 'Light'].includes(texture))
  )
    return res.status(400).json({
      message: 'Check the selected Indian location and field values.',
    });
  const key = [+latitude, +longitude, month].join('|');
  try {
    const weather = outlook(+latitude, +longitude);
    let record = cache.get(key);
    if (!record || Date.now() - record.time > 86400000) {
      const report = await climate(+latitude, +longitude, month);
      record = { time: Date.now(), report };
      if (cache.size >= 150) cache.delete(cache.keys().next().value);
      cache.set(key, record);
    }
    const { temp, rows } = record.report;
    res.json({
      temp,
      rows: rows.map(({ year, rain, temp }) => ({ year, rain, temp })),
      ...shortlist(rows, req.body, await weather),
      month,
      source: 'Open-Meteo',
    });
  } catch {
    res.status(503).json({
      message:
        'Complete local climate history could not be retrieved. Please retry. No crops were ranked.',
    });
  }
});
export default router;
