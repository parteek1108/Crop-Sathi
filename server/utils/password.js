import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + (await derive(password, salt, 64)).toString('hex');
}
export async function verifyPassword(password, stored) {
  const correct = /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(stored || '');
  const [salt, hash] = correct ? stored.split(':') : ['0'.repeat(32), '0'.repeat(128)];
  const actual = await derive(password, salt, 64);
  return timingSafeEqual(actual, Buffer.from(hash, 'hex')) && correct;
}
