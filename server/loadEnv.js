import fs from 'node:fs';
import { parseEnv } from 'node:util';
import { homedir } from 'node:os';
import { resolve, join } from 'node:path';

const isolated = process.env.CROP_SATHI_TEST_ENV === 'yes' || process.env.NODE_ENV === 'test';
const fromFile = (path) =>
  !isolated && fs.existsSync(path) ? parseEnv(fs.readFileSync(path, 'utf8')) : {};
const config = fromFile(new URL('.env', import.meta.url));
const dir = resolve(
  process.env.CROP_SATHI_DATA_DIR || config.CROP_SATHI_DATA_DIR || join(homedir(), '.crop-sathi'),
);
export const settingsPath = join(dir, 'services.env');
const saved = fromFile(settingsPath);
export const shellKeys = new Set(Object.keys(process.env));
for (const [k, v] of Object.entries({ ...config, ...saved })) {
  if (!shellKeys.has(k)) process.env[k] = v;
}
