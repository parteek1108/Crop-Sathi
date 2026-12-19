import { Router } from 'express';
import { addMessage, listMessages } from '../utils/store.js';
import { allow } from '../utils/verify.js';
const router = Router();
router.post('/', async (req, res) => {
  const { name, subject, message } = req.body;
  if (![name, subject, message].every((v) => typeof v === 'string' && v.trim() && v.length <= 1500))
    return res.status(400).json({ message: 'Fill in all fields.' });
  if (!(await allow('feedback:' + req.ip, 10, 3600000)))
    return res.status(429).json({ message: 'Please wait.' });
  await addMessage({ name: name.trim(), subject: subject.trim(), message: message.trim() });
  res.status(201).json({ success: true });
});
router.get('/', async (req, res) => {
  const key = process.env.ADMIN_KEY;
  if (!key || req.get('x-admin-key') !== key)
    return res.status(403).json({ message: 'Wrong or missing admin key.' });
  res.json({ success: true, data: await listMessages() });
});
export default router;
