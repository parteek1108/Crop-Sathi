// Standalone setup process. Never mounted in the farmer-facing Express application.
import express from 'express';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseEnv } from 'node:util';
import { settingsPath, shellKeys } from './loadEnv.js';
import { databaseCheck, mandiCheck, smsCheck } from './utils/checks.js';
import { smsMode } from './utils/twilio.js';

const first = process.argv.includes('--first');
const launch = first || process.argv.includes('--launch');
if (first && process.env.MONGODB_URI) process.exit(0);
const ticket = randomBytes(32).toString('hex');
const app = express();
app.disable('x-powered-by');
const saved = {
  mongo: !!process.env.MONGODB_URI,
  mandi: !!process.env.DATA_GOV_IN_API_KEY,
  sms: smsMode() === 'ready',
};
function save(next) {
  const old = existsSync(settingsPath) ? parseEnv(readFileSync(settingsPath, 'utf8')) : {};
  if (Object.keys(next).some((k) => shellKeys.has(k) && process.env[k] !== next[k]))
    throw Object.assign(Error(), {
      safe: 'An environment variable overrides this setting. Update it in your terminal.',
    });
  for (const value of Object.values(next))
    if (/['\r\n\0]/.test(value))
      throw Object.assign(Error(), {
        safe: 'Check the input. Encode special characters in your connection string.',
      });
  const entries = Object.entries({ ...old, ...next });
  const text = entries.map(([k, v]) => k + "='" + v + "'").join('\n') + '\n';
  const parsed = parseEnv(text);
  if (entries.some(([k, v]) => parsed[k] !== v)) throw Error('Configuration did not round-trip');
  mkdirSync(dirname(settingsPath), { recursive: true, mode: 0o700 });
  const tmp = settingsPath + '.' + randomUUID();
  writeFileSync(tmp, text, { flag: 'wx', mode: 0o600 });
  renameSync(tmp, settingsPath);
}
function value(input) {
  return typeof input === 'string' ? input.trim() : '';
}
const denied = (safe) => {
  throw Object.assign(Error(), { safe });
};
function mongoUri(body) {
  let uri = value(body.uri);
  if (body.password) {
    if (!/:(<db_password>|<password>)@/.test(uri))
      denied(
        'Paste the Atlas template containing <db_password>, or leave the separate password field blank.',
      );
    uri = uri.replace(
      /:(<db_password>|<password>)@/,
      () => ':' + encodeURIComponent(body.password).replaceAll("'", '%27') + '@',
    );
  }
  if (/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(uri)) return uri;
  if (!/^mongodb\+srv:\/\/[^\s:@/]+:[^\s:@/?#]+@[a-z0-9.-]+\.mongodb\.net(\/[^\s#]*)?$/i.test(uri))
    denied(
      'Use the Atlas Drivers URI with the password filled in or the template with <db_password>.',
    );
  const params = new URLSearchParams(uri.split('?')[1] || '');
  for (const name of params.keys())
    if (
      !['retrywrites', 'w', 'appname', 'authsource', 'readpreference', 'maxpoolsize'].includes(
        name.toLowerCase(),
      )
    )
      denied('Use the default connection string from Atlas → Connect → Drivers.');
  return uri;
}
function smsConfig(body) {
  const fields = {
    TWILIO_VERIFY_SERVICE_SID: value(body.service),
    TWILIO_ACCOUNT_SID: '',
    TWILIO_AUTH_TOKEN: '',
    TWILIO_API_KEY: '',
    TWILIO_API_SECRET: '',
    TWILIO_CLIENT_ID: '',
    TWILIO_CLIENT_SECRET: '',
    REQUIRE_SMS: 'true',
  };
  const key = value(body.key),
    secret = value(body.secret);
  if (body.method === 'oauth') {
    fields.TWILIO_CLIENT_ID = key;
    fields.TWILIO_CLIENT_SECRET = secret;
  } else if (body.method === 'api') {
    fields.TWILIO_API_KEY = key;
    fields.TWILIO_API_SECRET = secret;
  } else if (body.method === 'account') {
    fields.TWILIO_ACCOUNT_SID = key;
    fields.TWILIO_AUTH_TOKEN = secret;
  } else denied('Choose a credential type.');
  return fields;
}
let busy = false;
let origin;
app.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy':
      "default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-" +
      ticket +
      "'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  });
  if ('http://' + req.headers.host !== origin || req.path !== '/' + ticket)
    return res.sendStatus(404);
  if (
    req.method === 'POST' &&
    (req.get('Origin') !== origin || req.get('X-Setup') !== ticket || !req.is('application/json'))
  )
    return res.sendStatus(403);
  next();
});
app.use(express.json({ limit: '6kb' }));
app.get('/' + ticket, (_req, res) => {
  const html = readFileSync(new URL('./setup.html', import.meta.url), 'utf8');
  res.type('html').send(
    html
      .replaceAll('@@TICKET@@', ticket)
      .replace('@@SAVED@@', JSON.stringify(saved))
      .replace('@@MODE@@', launch ? 'Launch Crop Sathi' : 'Finish setup'),
  );
});
app.post('/' + ticket, async (req, res) => {
  if (busy) return res.status(409).json({ message: 'Another check is in progress.' });
  busy = true;
  try {
    const { action } = req.body;
    if (action === 'finish') {
      if (!saved.mongo) denied('Connect MongoDB first.');
      res.json({
        message: launch
          ? 'Starting Crop Sathi in a new tab. You can close this page.'
          : 'Setup complete. Restart Crop Sathi to load your changes.',
      });
      server.close();
      clearTimeout(deadline);
      return;
    }
    let fields, message;
    if (action === 'mongo') {
      const uri = mongoUri(req.body);
      message = await databaseCheck(uri);
      fields = { MONGODB_URI: uri };
    } else if (action === 'mandi') {
      const key = value(req.body.key);
      message = await mandiCheck(key);
      fields = { DATA_GOV_IN_API_KEY: key };
    } else if (action === 'sms') {
      fields = smsConfig(req.body);
      message = await smsCheck(fields);
    } else denied('Unknown request.');
    save(fields);
    saved[action] = true;
    res.json({ message: message + ' Saved.', saved });
  } catch (e) {
    res
      .status(400)
      .json({
        message:
          e.safe ||
          'Check the network, credentials and local file permissions. Settings were not changed.',
      });
  } finally {
    busy = false;
  }
});
app.use((_err, _req, res, _next) => {
  void _next;
  res.status(400).json({ message: 'Invalid request.' });
});
const server = app.listen(0, '127.0.0.1', () => {
  origin = 'http://127.0.0.1:' + server.address().port;
  const url = origin + '/' + ticket;
  console.log('Open this private setup URL on this computer. Do not share it.\n' + url);
  if (process.platform === 'win32' && process.env.BROWSER !== 'none') {
    const proc = spawn('explorer.exe', [url], { detached: true, stdio: 'ignore' });
    proc.on('error', () => console.log('Open the setup URL manually.'));
    proc.unref();
  }
});
const deadline = setTimeout(
  () => {
    console.log('Setup timed out. Reopen setup when ready.');
    server.close();
    process.exitCode = 1;
  },
  30 * 60 * 1000,
);
