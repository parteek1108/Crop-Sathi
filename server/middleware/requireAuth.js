import { verifyToken } from '../utils/token.js';
import { findUserById } from '../utils/store.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const payload = verifyToken(header.startsWith('Bearer ') ? header.slice(7) : '');
  const user = payload?.typ === 'session' ? findUserById(payload.sub) : null;
  if (!user) {
    return res.status(401).json({ success: false, message: 'Please log in again.' });
  }
  req.user = user;
  next();
}
