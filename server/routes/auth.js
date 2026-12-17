import { Router } from 'express';
import { findUserByPhone, createUser, save, publicUser } from '../utils/store.js';
import { signToken } from '../utils/token.js';
import { normalizePhone } from '../utils/phone.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { geocodeLocation } from '../utils/geocode.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();
const SESSION_TTL = 7 * 24 * 3600;

const sessionFor = (user) => signToken({ sub: user.id, typ: 'session' }, SESSION_TTL);

router.post('/signup', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = normalizePhone(req.body.phone);
  const location = String(req.body.location || '').trim();
  const password = String(req.body.password || '');

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ success: false, message: 'Enter your full name (2-60 characters).' });
  }
  if (!phone) {
    return res.status(400).json({ success: false, message: 'Enter a valid 10-digit Indian mobile number.' });
  }
  if (location.length < 2 || location.length > 100) {
    return res.status(400).json({ success: false, message: 'Enter your village / city.' });
  }
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }
  if (findUserByPhone(phone)) {
    return res.status(409).json({ success: false, message: 'This mobile number is already registered. Please login with your password.' });
  }

  const geo = await geocodeLocation(location);
  const user = createUser({
    phone, name, location, passwordHash: hashPassword(password),
    resolvedLocation: geo.resolvedLocation, state: geo.state,
    latitude: geo.latitude, longitude: geo.longitude, geocoded: geo.geocoded,
  });
  res.status(201).json({ success: true, isNew: true, token: sessionFor(user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const password = String(req.body.password || '');

  if (!phone) {
    return res.status(400).json({ success: false, message: 'Enter a valid 10-digit Indian mobile number.' });
  }
  if (!password) {
    return res.status(400).json({ success: false, message: 'Enter your password.' });
  }

  const user = findUserByPhone(phone);
  if (!user) {
    return res.status(404).json({ success: false, message: 'No account found for this mobile number. Please sign up first.' });
  }

  if (!user.passwordHash) {
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    user.passwordHash = hashPassword(password);
    save();
  } else if (!verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ success: false, message: 'Incorrect password for this mobile number.' });
  }

  res.json({ success: true, isNew: false, token: sessionFor(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: publicUser(req.user) });
});

export default router;
