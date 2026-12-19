import { readFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { normalizePhone } from './phone.js';
import { connectApp } from './mongo.js';
export const { db, client } = await connectApp();
const users = db.collection('users');
// Username accounts cannot reserve a mobile number. Keep the existing unique
// phone index and every existing user's id intact, including active sessions.
const usernameUsers = db.collection('usernameUsers');
const accounts = (id) => (id.startsWith('username:') ? usernameUsers : users);
const messages = db.collection('messages');
export const publicUser = ({
  id,
  name,
  phone,
  username,
  location,
  district,
  resolvedLocation,
  state,
  latitude,
  longitude,
  geocoded,
  verified,
  watch,
}) => ({
  id,
  name,
  phone,
  username,
  location,
  district,
  resolvedLocation,
  state,
  latitude,
  longitude,
  geocoded,
  watch,
  verified: Boolean(verified),
});
export const findUserById = (id) => accounts(id).findOne({ _id: id });
export const findUserByName = (username) => usernameUsers.findOne({ username });
export const findUserByPhone = (phone) => users.findOne({ phone });
export async function createUsernameUser({ username, name, location, passwordHash, geo }) {
  const id = 'username:' + randomUUID();
  const user = {
    ...geo,
    id,
    _id: id,
    username,
    name,
    location,
    passwordHash,
    verified: false,
    crops: [],
    createdAt: new Date().toISOString(),
  };
  await usernameUsers.insertOne(user);
  return user;
}
export async function createUser({
  phone,
  passwordHash,
  id = randomUUID(),
  verified = false,
  crops = [],
  ...details
}) {
  const user = {
    createdAt: new Date().toISOString(),
    ...details,
    phone,
    passwordHash,
    verified,
    crops,
    id,
    _id: id,
  };
  await users.insertOne(user);
  return user;
}
export const updateProfile = (user, fields) =>
  accounts(user.id).findOneAndUpdate(
    { _id: user.id },
    { $set: fields },
    { returnDocument: 'after' },
  );
export async function addCrop(userId, crop) {
  const r = await accounts(userId).updateOne(
    { _id: userId, 'crops.29': { $exists: false } },
    { $push: { crops: crop } },
  );
  return r.modifiedCount;
}
export async function deleteCrop(userId, id) {
  const r = await accounts(userId).updateOne(
    { _id: userId, 'crops.id': id },
    { $pull: { crops: { id } } },
  );
  // Keep the historical name with each entry even after a crop is removed.
  if (r.modifiedCount)
    await db
      .collection('entries')
      .updateMany({ user_id: userId, crop_id: id }, { $set: { crop_id: null } });
  return r.modifiedCount;
}
export function addMessage(data) {
  const msg = { id: randomUUID(), receivedAt: new Date().toISOString(), ...data };
  return messages.insertOne({ _id: msg.id, ...msg });
}
export const listMessages = () =>
  messages
    .find({}, { projection: { _id: 0 } })
    .sort({ receivedAt: -1 })
    .limit(500)
    .toArray();

// Explicit, repeatable import. Never replace an account or carry over old sessions.
export async function importLegacy(file) {
  if (!existsSync(file)) throw Error('Missing legacy store');
  const legacy = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(legacy.users)) throw Error('Unexpected legacy data');
  const counts = { imported: 0, skipped: 0, messages: 0 };
  for (const u of legacy.users) {
    const phone = normalizePhone(u.phone);
    if (
      !phone ||
      typeof u.id !== 'string' ||
      !/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(u.passwordHash || '') ||
      !Array.isArray(u.crops || [])
    ) {
      counts.skipped++;
      continue;
    }
    try {
      await createUser({
        ...publicUser(u),
        phone,
        verified: false,
        passwordHash: u.passwordHash,
        createdAt: u.createdAt,
        crops: u.crops || [],
      });
      counts.imported++;
    } catch (e) {
      if (e.code !== 11000) throw e;
      counts.skipped++;
    }
  }
  for (const msg of legacy.messages || []) {
    if (typeof msg.id !== 'string') continue;
    const result = await messages.updateOne(
      { _id: msg.id },
      { $setOnInsert: msg },
      { upsert: true },
    );
    counts.messages += result.upsertedCount;
  }
  return counts;
}
