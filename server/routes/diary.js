import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { db } from '../utils/store.js';
import { isDay, indiaToday } from '../utils/dates.js';
const entries = db.collection('entries');
const router = Router();
router.get('/', async (req, res) => {
  const items = await entries
    .find({ user_id: req.user.id }, { projection: { _id: 0, user_id: 0 } })
    .sort({ day: -1, _id: -1 })
    .toArray();
  res.json({ data: items });
});
router.post('/', async (req, res) => {
  const { kind, day, amount, cropId } = req.body;
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const crop = req.user.crops.find((c) => c.id === cropId);
  const task = kind === 'task';
  if (
    !['expense', 'sale', 'task'].includes(kind) ||
    !isDay(day) ||
    day < '2000-01-01' ||
    day > '2099-12-31' ||
    (!task && day > indiaToday()) ||
    !title ||
    title.length > 100 ||
    (cropId && !crop)
  )
    return res.status(400).json({ message: 'Check the entry and date.' });
  const paise = task ? null : Math.round(Number(amount) * 100);
  if (!task && (!/^\d{1,8}(\.\d{1,2})?$/.test(String(amount)) || paise < 1))
    return res.status(400).json({ message: 'Enter an amount greater than zero.' });
  const id = randomUUID();
  await entries.insertOne({
    id,
    user_id: req.user.id,
    crop_id: crop?.id || null,
    crop: crop?.name || null,
    kind,
    day,
    title,
    paise,
    done: 0,
  });
  res.status(201).json({ id });
});
router.patch('/:id', async (req, res) => {
  if (typeof req.body.done !== 'boolean')
    return res.status(400).json({ message: 'Check task status.' });
  const result = await entries.updateOne(
    { id: req.params.id, user_id: req.user.id, kind: 'task' },
    { $set: { done: Number(req.body.done) } },
  );
  res.status(result.matchedCount ? 200 : 404).json({ success: !!result.matchedCount });
});
router.delete('/:id', async (req, res) => {
  const result = await entries.deleteOne({ id: req.params.id, user_id: req.user.id });
  res.status(result.deletedCount ? 200 : 404).json({ success: !!result.deletedCount });
});
export default router;
