import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'storage');
const file = path.join(dir, 'db.json');

let db = { users: [], messages: [], jwtSecret: null };
let loadedAt = 0;

function load() {
  try {
    const stat = fs.statSync(file);
    if (stat.mtimeMs === loadedAt) return db;
    db = { users: [], messages: [], jwtSecret: null, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
    loadedAt = stat.mtimeMs;
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not read db.json:', err.message);
  }
  return db;
}

export function save() {
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, file);
  loadedAt = fs.statSync(file).mtimeMs;
}

load();
if (!db.jwtSecret) {
  db.jwtSecret = crypto.randomBytes(48).toString('hex');
  save();
}

export const dbInfo = () => ({ file, users: load().users.length });
export const getJwtSecret = () => process.env.JWT_SECRET || load().jwtSecret;
export const findUserByPhone = (phone) => load().users.find((u) => u.phone === phone) || null;
export const findUserById = (id) => load().users.find((u) => u.id === id) || null;

export function createUser(data) {
  const user = { id: crypto.randomUUID(), crops: [], createdAt: new Date().toISOString(), ...data };
  load().users.push(user);
  save();
  return user;
}

export function addMessage(data) {
  const entry = { id: crypto.randomUUID(), receivedAt: new Date().toISOString(), ...data };
  load().messages.push(entry);
  save();
  return entry;
}

export const listMessages = () => [...load().messages].reverse();

export const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  phone: u.phone,
  location: u.location,
  resolvedLocation: u.resolvedLocation,
  state: u.state,
  latitude: u.latitude,
  longitude: u.longitude,
  geocoded: u.geocoded,
});
