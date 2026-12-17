import './loadEnv.js';
import express from 'express';
import cors from 'cors';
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
import { dbInfo } from './utils/store.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl.split('?')[0]}`);
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Crop-Sathi API is up and running 🌱',
    integrations: { dataGovIn: Boolean(process.env.DATA_GOV_IN_API_KEY) },
    database: dbInfo(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/contact', contactRoutes);

app.use('/api/crop-advisory', requireAuth, cropAdvisoryRoutes);
app.use('/api/fertilizers', requireAuth, fertilizerRoutes);
app.use('/api/market-prices', requireAuth, marketPriceRoutes);
app.use('/api/weather', requireAuth, weatherRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/farmer', farmerRoutes);

const distPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🌾 Crop-Sathi backend running at http://localhost:${PORT}`);
  console.log(`   data.gov.in key: ${process.env.DATA_GOV_IN_API_KEY ? 'set' : 'not set'}`);
});
