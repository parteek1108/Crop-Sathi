import { smsFailure } from '../utils/twilio.js';
import { Router } from 'express';
import { updateProfile, findUserByPhone, createUser, publicUser } from '../utils/store.js';
import { normalizePhone } from '../utils/phone.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { geocodeLocation } from '../utils/geocode.js';
import { currentUser, startSession, endSession, requireAuth } from '../middleware/requireAuth.js';
import { smsMode, allow, sendSMS, checkSMS } from '../utils/verify.js';

const router = Router();
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const limited = (res) => fail(res, 429, 'Too many attempts. Please wait and try again.');
function unavailable(res, error) {
  const reason = smsFailure(error);
  if (error)
    console.warn(
      'Verify request failed',
      reason,
      error.providerStatus || '-',
      error.providerCode || '-',
    );
  const message = {
    sms_limit: 'Too many SMS attempts. Wait before requesting a new code.',
    sms_trial: 'The SMS trial can only send codes to numbers registered with the provider.',
    sms_blocked: 'The provider blocked SMS delivery to this number.',
    sms_number: 'Check the mobile number. This number cannot receive a code.',
    sms_config: 'The SMS service needs attention. Please contact support.',
    sms_unavailable: 'SMS is unavailable. Please try again later.',
  }[reason];
  res.status(reason === 'sms_limit' ? 429 : 503).json({ success: false, message });
}
const wrong = (res) => fail(res, 400, 'Incorrect or expired OTP. Try again.');
const duplicate = (res) => fail(res, 409, 'This number is already registered. Sign in instead.');
const finish = async (req, res, user, isNew = false) => {
  await startSession(req, res, user);
  res.status(isNew ? 201 : 200).json({ success: true, user: publicUser(user), isNew });
};
const route = (handler) => (req, res, next) => handler(req, res).catch(next);
router.get('/session', async (req, res) => {
  let user;
  try {
    user = await currentUser(req);
  } catch {
    return res.status(503).json({ message: 'Account database unavailable. Try again.' });
  }
  res.json({ user: user ? publicUser(user) : null, sms: smsMode() });
});
router.get('/me', requireAuth, (req, res) =>
  res.json({ success: true, data: publicUser(req.user) }),
);
router.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.json({ success: true });
});
router.use(async (req, res, next) => {
  const phone = normalizePhone(req.body?.phone);
  if (!phone) return fail(res, 400, 'Enter a valid Indian mobile number.');
  if (
    !(await allow('auth:' + req.ip, 60, 600000)) ||
    !(await allow('auth-phone:' + phone, 18, 600000))
  )
    return limited(res);
  req.phone = phone;
  next();
});
router.post(
  '/otp/send',
  route(async (req, res) => {
    const { phone } = req;
    const { purpose, consent } = req.body;
    if (smsMode() !== 'ready') return unavailable(res);
    if (!['signup', 'login', 'verify'].includes(purpose) || consent !== true)
      return fail(res, 400, 'Confirm SMS consent first.');
    const user = await findUserByPhone(phone);
    if (purpose === 'signup' && user) return duplicate(res);
    if (purpose === 'login' && !user?.verified)
      return fail(res, 400, 'Use your password first and verify your number in My farm.');
    if (purpose === 'verify' && ((await currentUser(req))?.phone !== phone || user?.verified))
      return fail(res, 403, 'Sign in first.');
    if (
      !(await allow('sms-ip:' + req.ip, 10, 3600000)) ||
      !(await allow('sms-gap:' + phone, 1, 60000)) ||
      !(await allow('sms-number:' + phone, 4, 3600000)) ||
      !(await allow('sms-total', 80, 86400000))
    )
      return limited(res);
    try {
      await sendSMS(phone, purpose);
      res.json({ success: true });
    } catch (error) {
      return unavailable(res, error);
    }
  }),
);
router.post(
  '/signup',
  route(async (req, res) => {
    const { phone } = req;
    const name = String(req.body.name || '').trim(),
      location = String(req.body.location || '').trim();
    const { password, code } = req.body;
    if (name.length < 2 || name.length > 60 || location.length < 2 || location.length > 100)
      return fail(res, 400, 'Check your name and village.');
    if (typeof password !== 'string' || password.length < 8 || password.length > 100)
      return fail(res, 400, 'Use a password of 8 to 100 characters.');
    if (await findUserByPhone(phone)) return duplicate(res);
    if (smsMode() === 'incomplete') return unavailable(res);
    const verified = smsMode() === 'ready';
    if (verified) {
      try {
        if (!(await checkSMS(phone, 'signup', code))) return wrong(res);
      } catch (error) {
        return unavailable(res, error);
      }
    }
    const [geo, passwordHash] = await Promise.all([
      geocodeLocation(location),
      hashPassword(password),
    ]);
    try {
      const user = await createUser({ name, phone, location, passwordHash, verified, ...geo });
      return finish(req, res, user, true);
    } catch (e) {
      if (e.code === 11000) return duplicate(res);
      throw e;
    }
  }),
);
router.post(
  '/login',
  route(async (req, res) => {
    const user = await findUserByPhone(req.phone);
    const { password } = req.body;
    if (
      typeof password !== 'string' ||
      !password ||
      password.length > 100 ||
      !(await verifyPassword(password, user?.passwordHash)) ||
      !user
    )
      return fail(res, 401, 'Incorrect mobile number or password.');
    return finish(req, res, user);
  }),
);
router.post(
  '/otp/login',
  route(async (req, res) => {
    const user = await findUserByPhone(req.phone);
    if (smsMode() !== 'ready') return unavailable(res);
    try {
      if (!user?.verified || !(await checkSMS(req.phone, 'login', req.body.code)))
        return wrong(res);
    } catch (error) {
      return unavailable(res, error);
    }
    return finish(req, res, user);
  }),
);
router.post(
  '/otp/verify',
  requireAuth,
  route(async (req, res) => {
    if (smsMode() !== 'ready') return unavailable(res);
    try {
      if (req.user.phone !== req.phone || !(await checkSMS(req.phone, 'verify', req.body.code)))
        return wrong(res);
    } catch (error) {
      return unavailable(res, error);
    }
    await updateProfile(req.user, { verified: true });
    res.json({ success: true, user: publicUser({ ...req.user, verified: true }) });
  }),
);
export default router;
