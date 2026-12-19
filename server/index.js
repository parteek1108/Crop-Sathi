import './loadEnv.js';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import cropAdvisoryRoutes from './routes/cropAdvisory.js';
import fertilizerRoutes from './routes/fertilizers.js';
import marketPriceRoutes from './routes/marketPrices.js';
import weatherRoutes from './routes/weather.js';
import dashboardRoutes from './routes/dashboard.js';
import contactRoutes from './routes/contact.js';
import authRoutes from './routes/auth.js';
import farmerRoutes from './routes/farmer.js';
import { requireAuth } from './middleware/requireAuth.js';

import diary from './routes/diary.js';
import { smsMode, checkService, smsFailure } from './utils/twilio.js';
import { db } from './utils/store.js';
let verifyAccess = 'unchecked';
const traffic = new Map();
const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Referrer-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy':
      "default-src 'self'; connect-src 'self' https://api.open-meteo.com; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  });
  next();
});
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (!['GET', 'HEAD'].includes(req.method)) {
    if (
      req.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      req.get('Sec-Fetch-Site') === 'cross-site'
    )
      return res.status(403).json({ message: 'Use this site to submit the form.' });
    if (req.get('Origin')) {
      try {
        if (new URL(req.get('Origin')).host !== req.get('Host')) throw Error();
      } catch {
        return res.status(403).json({ message: 'Please reload the page.' });
      }
    }
  }
  const current = Date.now();
  if (traffic.size > 1024)
    for (const [key, slot] of traffic) if (slot.until < current) traffic.delete(key);
  const limit = traffic.get(req.ip);
  if (!limit || limit.until < current) traffic.set(req.ip, { count: 1, until: current + 60000 });
  else if (++limit.count > 360) return res.status(429).json({ message: 'Please wait a minute.' });
  next();
});
app.use(express.json({ limit: '16kb' }));
app.get('/api/health', async (req, res) => {
  await db.command({ ping: 1 });
  res.json({
    success: true,
    message: 'Crop-Sathi API is up and running 🌱',
    integrations: { sms: smsMode(), dataGovIn: Boolean(process.env.DATA_GOV_IN_API_KEY) },
    database: 'MongoDB',
    verifyAccess,
    revision: process.env.RENDER_GIT_COMMIT?.slice(0, 7),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/contact', contactRoutes);

app.use('/api/crop-advisory', cropAdvisoryRoutes);
app.use('/api/fertilizers', fertilizerRoutes);
app.use('/api/market-prices', marketPriceRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/farmer', farmerRoutes);
app.use('/api/diary', requireAuth, diary);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({
    message: error.status === 400 ? 'Invalid request.' : 'Request could not be completed.',
  });
});

const distPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

export default app;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // A read-only service check does not send a verification or block startup.
  if (smsMode() === 'ready') {
    verifyAccess = 'checking';
    checkService().then(
      () => {
        verifyAccess = 'accessible';
      },
      (error) => {
        verifyAccess = smsFailure(error);
        console.warn(
          'Verify service check failed',
          verifyAccess,
          error.providerStatus || '-',
          error.providerCode || '-',
        );
      },
    );
  }
  app.listen(PORT, process.env.HOST || '127.0.0.1', () =>
    console.log('Crop Sathi API listening on port ' + PORT),
  );
}
