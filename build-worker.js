import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const assets = readdirSync('dist/assets').map((name) => '/assets/' + name);
const files = [
  '/index.html',
  '/fields.webp',
  '/logo.svg',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  ...assets,
];
const template = readFileSync('service-worker.js', 'utf8');
const hash = createHash('sha256').update(template);
for (const file of files) hash.update(readFileSync(join('dist', file)));
writeFileSync(
  'dist/sw.js',
  template
    .replace(/^\/\* global [^\n]+\n/, '')
    .replace('__PUBLIC_FILES__', JSON.stringify(files))
    .replace('__REVISION__', JSON.stringify(hash.digest('hex').slice(0, 16))),
);
