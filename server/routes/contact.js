import { Router } from 'express';
import { addMessage, listMessages } from '../utils/store.js';

const router = Router();

router.post('/', (req, res) => {
  const { name, phone, email, location, subject, message } = req.body;

  if (!name || !phone || !email || !subject || !message) {
    return res.status(400).json({
      success: false,
      message: 'name, phone, email, subject and message are required',
    });
  }

  addMessage({ name, phone, email, location: location || '', subject, message });

  res.status(201).json({
    success: true,
    message: 'Thank you for your message! We will get back to you soon.',
  });
});

router.get('/', (req, res) => {
  const key = process.env.ADMIN_KEY;
  if (!key || req.headers['x-admin-key'] !== key) {
    return res.status(403).json({ success: false, message: 'Wrong or missing admin key.' });
  }
  res.json({ success: true, data: listMessages() });
});

export default router;
