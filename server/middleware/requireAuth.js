import { createHash, randomBytes } from 'node:crypto';
import { db, findUserById } from '../utils/store.js';
const sessions = db.collection('sessions');
const secure = process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production';
const name = secure ? '__Host-cropsathi' : 'cropsathi';
const options = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
const digest = (v) => createHash('sha256').update(v).digest('hex');
function from(req) {
  const value = req.headers.cookie
    ?.split(/;\s*/)
    .find((c) => c.startsWith(name + '='))
    ?.slice(name.length + 1);
  return value ? digest(value) : '';
}
export async function currentUser(req) {
  const key = from(req);
  if (!key) return null;
  const row = await sessions.findOne({ _id: key, expires: { $gt: new Date() } });
  return row ? findUserById(row.user_id) : null;
}
export async function endSession(req, res) {
  const key = from(req);
  if (key) await sessions.deleteOne({ _id: key });
  res.clearCookie(name, options);
}
export async function startSession(req, res, user) {
  const token = randomBytes(32).toString('base64url');
  const remember = req.body.remember !== false;
  const ttl = (remember ? 30 * 24 : 12) * 3600_000;
  const key = from(req);
  if (key) await sessions.deleteOne({ _id: key });
  await sessions.insertOne({
    _id: digest(token),
    user_id: user.id,
    expires: new Date(Date.now() + ttl),
  });
  res.cookie(name, token, { ...options, ...(remember ? { maxAge: ttl } : {}) });
}
export async function requireAuth(req, res, next) {
  req.user = await currentUser(req);
  if (!req.user) return res.status(401).json({ success: false, message: 'Please sign in again.' });
  next();
}
