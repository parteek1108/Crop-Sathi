# Crop-Sathi

Full-stack crop advisory web app for Indian farmers. Farmers sign up with a mobile number and password, track their crops, get crop and fertilizer advice, live weather alerts and mandi prices for their area.

**Stack:** React 18 + Vite (frontend), Node.js + Express (backend, JSON file storage)

## Run locally

```bash
npm install
npm start
```

`npm install` also installs the server dependencies. `npm start` runs the frontend (port 5173) and the backend (port 5000) together. Open the `Local:` link shown in the terminal.

## Configuration

Create `server/.env` (see `server/.env.example`):

| Variable | Purpose |
|---|---|
| `DATA_GOV_IN_API_KEY` | Live mandi prices from data.gov.in (sample prices are shown without it) |
| `JWT_SECRET` | Secret for signing login tokens (generated automatically if empty) |
| `ADMIN_KEY` | Optional key to read contact form messages |

## Features

- Sign up and login with mobile number and password
- Farmer profile with saved crops and location
- Crop advisory and fertilizer advisory (rule-based, from reference tables in `server/data`)
- Live weather forecast and alerts (Open-Meteo)
- Mandi prices (data.gov.in)
- Contact form

## API

Public: `/api/health`, `/api/crop-advisory/*`, `/api/fertilizers/*`, `/api/market-prices`, `/api/weather/forecast`, `/api/contact`

Auth: `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`

Protected: `GET /api/farmer/profile`, `POST|DELETE /api/farmer/crops`, `PUT /api/farmer/location`

User data is stored in `server/storage/db.json`.
