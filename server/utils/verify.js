import { db } from './store.js';
import { createHash } from 'node:crypto';
import { verifyRequest } from './twilio.js';
export { smsMode } from './twilio.js';

const challenges = db.collection('challenges');
const buckets = db.collection('attempts');
export async function allow(key, limit, life) {
  const id = createHash('sha256').update(key).digest('hex');
  const now = new Date(),
    inactive = { $or: [{ $eq: [{ $type: '$expires' }, 'missing'] }, { $lte: ['$expires', now] }] };
  const result = await buckets.findOneAndUpdate(
    { _id: id },
    [
      {
        $set: {
          count: { $cond: [inactive, 1, { $add: ['$count', 1] }] },
          expires: { $cond: [inactive, new Date(now.getTime() + life), '$expires'] },
        },
      },
    ],
    { upsert: true, returnDocument: 'after' },
  );
  return result.count <= limit;
}
export async function sendSMS(phone, purpose) {
  const result = await verifyRequest('Verifications', { To: '+91' + phone, Channel: 'sms' });
  if (
    result.status !== 'pending' ||
    !/^VE[0-9a-f]{32}$/i.test(result.sid) ||
    result.to !== '+91' + phone
  )
    throw Error('SMS unavailable');
  await challenges.replaceOne(
    { _id: phone },
    { purpose, reference: result.sid, expires: new Date(Date.now() + 600000) },
    { upsert: true },
  );
}
export async function checkSMS(phone, purpose, code) {
  if (typeof code !== 'string' || !/^\d{4,10}$/.test(code)) return false;
  const challenge = await challenges.findOne({ _id: phone, purpose, expires: { $gt: new Date() } });
  if (!challenge) return false;
  const result = await verifyRequest('VerificationCheck', {
    VerificationSid: challenge.reference,
    Code: code,
  });
  if (
    result.status !== 'approved' ||
    result.to !== '+91' + phone ||
    result.sid !== challenge.reference
  )
    return false;
  return (
    (
      await challenges.deleteOne({
        _id: phone,
        purpose,
        reference: challenge.reference,
        expires: { $gt: new Date() },
      })
    ).deletedCount === 1
  );
}
