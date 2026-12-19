import '../loadEnv.js';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve, join } from 'node:path';

export const storage = resolve(process.env.CROP_SATHI_DATA_DIR || join(homedir(), '.crop-sathi'));
export function databasePath(filename) {
  if (process.env.NODE_ENV === 'test') return ':memory:';
  mkdirSync(storage, { recursive: true, mode: 0o700 });
  return join(storage, filename);
}
