# Crop Sathi 2.0

A mobile-first farm dashboard built with React, Express, Node.js and MongoDB. Start with **START-HERE.txt** for the Windows steps in Hinglish.

Farmers can look up nearby mandi reports, compare money left after transport, read the weather, explore crops and keep personal records. The main controls support Hindi and English. Some reference material, place names and provider messages remain in English. Reading aloud and voice input depend on device and browser support.

[Open Crop Sathi](https://crop-sathi-bh7k.onrender.com/) to check weather and prices without signing in. To save your farm, select **Sign up**, enter a name, username, town and password, then choose **Create account**. To register a mobile number instead, select **Use mobile OTP instead**. Each method creates a separate account.

## Start on Windows

1. Install [Node.js 24 LTS](https://nodejs.org/) or newer and extract the entire archive to a new folder. Keep an independent backup of your previous version, especially any private data.
2. Before using Atlas, rotate any shared database password and enable the laptop's current IP as described below.
3. Open **Start-Crop-Sathi.cmd**. The first run installs both packages and opens a private setup page. If the browser does not open, paste the printed loopback URL in a browser on this computer. Keep that URL private.
4. Use **Check and save** in each section. Set up all three services to use direct prices and phone verification. MongoDB is required for startup. Confirm the saved indicators, then click **Launch Crop Sathi**. Keep the terminal open. The normal local URL is http://127.0.0.1:8080/ and the launcher can choose another free port.
5. Close with Ctrl+C. Run **Start-Crop-Sathi.cmd** next time. To replace credentials, stop the app and open **Setup-Crop-Sathi.cmd**. The setup page expires after 30 minutes. Changes take effect when the application starts again.

For macOS, Linux or a manual Windows install, use a terminal in the folder containing this README. In PowerShell, use `npm.cmd` if script execution is restricted.

```sh
npm ci
npm run setup
npm run doctor
npm start
```

The root installation runs a second locked install in server/. During manual setup, open the private link printed by the command, save each service, then click Finish setup. The doctor command reports connection checks and sends no SMS. It tests the public copy when the government key is missing. Look for **Direct mandi feed** to verify your key. Use the URL printed by npm start.

## Connect your services

### 1. MongoDB Atlas

- In [Atlas](https://cloud.mongodb.com/), choose the project that owns the cluster. Under Security → Database & Network Access → Database Users, edit your database user, choose Edit Password and save a new password. Give it readWrite on `crop_sathi`. The Atlas website login and the database user are separate credentials.
- On the laptop's actual Wi-Fi or hotspot, open **Network Access → IP Access List → Add IP Address → Add My Current IP Address → Confirm**. Wait for Active. Some versions show **Database & Network Access** in the sidebar. Add the new address when changing networks. Avoid allowing all IPs. [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- Go to Clusters → Connect → Drivers → Node.js. Copy the connection string. If the template contains `<db_password>`, enter the raw database password in the separate password box. The setup page handles URL encoding. With a full URI, encode special characters once and leave the separate password blank.
- The check inserts, reads and deletes a temporary document in `crop_sathi.setup_checks`. Startup creates the remaining collections and indexes. A running private MongoDB on this computer can also use `mongodb://127.0.0.1:27017/`. There is no automatic change of database if Atlas goes down.
- Node uses Google DNS for SRV queries. Set ATLAS_DNS=system to keep the system resolvers, for example on a private network. On DNS errors like querySrv ECONNREFUSED, check the copied hostname and try a different trusted network that supports DNS SRV lookups. On timeout, check the cluster is running, the current public IP is allowed and outbound connections are permitted. Keep TLS enabled.

### 2. Mandi prices

Use the key from your [data.gov.in account](https://www.data.gov.in/) with the [AGMARKNET daily market price resource](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070). Enter just the key. The connection test requests a page of up to 500 Haryana records directly from api.data.gov.in and reports the row count. A successful connection can have zero wheat reports. HTTP 401 or 403 requires checking the key or resource access. HTTP 429 indicates a provider limit.

### 3. Twilio Verify

Open [Twilio Console](https://console.twilio.com/) → Verify → Services. Use the **Verify Service SID starting with VA**. For a trial, check the Service SID in Try out Verify. Choose the pair whose field names match your dashboard.

| Credential type | First field | Second field |
| --- | --- | --- |
| OAuth App, Client Credentials grant | Client ID from the same app's Credentials tab | Client Secret |
| API Key | API Key SID beginning SK | Its API Key Secret |
| Account | Account SID beginning AC | Account Auth Token |

A secret's first two characters do not identify it. Do not interchange the three pairs. For [OAuth](https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps) or restricted keys, allow the [Verify permissions](https://docs-resources.prod.twilio.com/documents/Twilio_Restricted_API_Keys_Permissions_-_Verify_Permissions.pdf) below.

- `twilio/verify/service/read`
- `twilio/verify/verification/create`
- `twilio/verify/verification-check/create`

Check [India SMS geo permissions](https://www.twilio.com/docs/verify/preventing-toll-fraud/verify-geo-permissions). A [Twilio trial](https://www.twilio.com/docs/usage/trials/try-out-verify) limits recipients to verified numbers. Check your trial balance or billing before use.

**Check and save Twilio** reads the service without sending a message. To test actual delivery, use your own eligible Indian number, start signup, read the consent notice, choose **Send SMS code** and enter the received code in the app. Usage charges may apply. Use Verify logs in the console to diagnose blocked delivery. Never share the verification code.

Twilio settings enable mandatory verification for new mobile accounts. The server stores the provider's reference, purpose and expiry. Twilio checks the code. A match must be approved for the same phone and reference. The app enforces a 60-second resend delay, a ten-minute maximum challenge lifetime, four send attempts per number per hour and further IP and daily limits. With no Twilio settings, password signup works and the number stays unverified. Partial configuration or REQUIRE_SMS=true with missing credentials blocks new mobile signups. Verified users can sign in with a code or password.

## Account persistence and migration

Username accounts use a separate MongoDB collection and a unique lowercase username. They cannot claim a phone number, receive phone codes or access an existing mobile account. Sign in using the username or registered phone number you chose.

Signup creates a session immediately. **Keep me signed in for 30 days** is on by default. On a shared computer, clear it for a session cookie with a 12-hour server limit, then explicitly log out. Stay on the same hostname and browser profile. Private tabs, clearing site data and switching between localhost and 127.0.0.1 affect cookies.

Passwords use salted scrypt hashes. An HttpOnly, SameSite cookie holds a random token. MongoDB stores the token digest with a user and expiry. Expiration is checked on access and TTL indexes clean up expired records. Logout revokes the current session. A unique phone index protects concurrent signup. Crops and the price watch belong to the user account. Diary entries are scoped by authenticated user and money is stored in paise.

**Upgrade from a JSON installation**. If your old computer has `server/storage/db.json`, back it up first. There are no prior personal accounts inside this release. Before creating an account with the same number, connect MongoDB and copy only that file to the same path in the new project. Create the storage folder if needed. Run `npm run import:legacy` from the root. It imports supported accounts, password hashes, crops and feedback. Duplicates are skipped. Old sessions are discarded. Check the summary, move the JSON back to private storage, sign in once with the old password and verify the number in My farm. Without a previous database, old accounts cannot be reconstructed.

## Weather, prices and offline use

- The default guest location is Jind, Haryana. Change it using the town selector or save the farm location in My farm. Supported local names resolve from the bundled index first. Other searches can send the town name to Open-Meteo. The app uses town coordinates for the [weather request](https://open-meteo.com/en/docs). Check that the displayed place matches the farm.
- Weather checks every ten minutes while open. The server requests seven explicit dates in India time. It uses recent model readings and the daily forecast. Old saved forecasts show their original dates. Forecasts are estimates. Follow local official warnings for dangerous weather.
- Choose a crop to see nearby prices. The app checks every 15 minutes while open. Publication is daily and market coverage varies. Arrival date and fetch time mean different things. Prices are wholesale modal rupees per quintal. The backend validates prices and dates, groups by market, crop, variety and grade and searches up to ten 500-row pages within a time budget. Check partial coverage labels.
- Nearby results use straight-line town distances up to 75 km in the selected state. Markets with unknown coordinates can match by district. The actual travel distance and yard location may differ. Results farther away are collapsed.
- A comparison requires matching crop, date and non-empty reported quality. The estimate multiplies modal price by quantity and subtracts the round trip cost. Other expenses and actual bids can change the result. Confirm grade and price with the mandi before travel. A personal target checks one crop near the saved farm while Home is open. It uses only today's matching local reports from a current fetch. There are no background alerts or price SMS.
- If direct access fails, the application can use a dated [public AGMARKNET copy](https://github.com/rana06man-gif/kisan-setu-mandi-data) with narrower coverage or saved reports. The interface identifies the source. A valid empty result remains empty. No government key is sent to the copy. Local SQLite stores only public price history and snapshots.
- After a successful visit, the built app can reopen its interface offline. The same tab can show recently viewed public reports matching the town and crop from session storage for up to seven days. The service worker caches static files only. Accounts, verification, synchronization and diary changes require a connection. A private diary is never cached by the service worker.

The Indian town index in server/data/towns.json adapts [GeoNames cities500 and administrative codes](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Names, districts and coordinates were extracted and regrouped by state.

## Crop advisory

Enter a village or nearby town and state. Confirm the matching place if multiple results appear. The place name can be sent to [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api). The coordinates and sowing month determine which [historical weather](https://open-meteo.com/en/docs/historical-weather-api) is retrieved. Three completed 120-day windows are used, starting on the first of the chosen month, with a ten-day archive buffer. Rain totals are context only. Enter usable seasonal water separately.

Crop cards show up to three candidates from eight [FAO EcoCrop](https://ecocrop.apps.fao.org/) profiles. Each profile includes an EcoCrop ID. Daily temperature fit and optional soil pH, texture and water checks screen candidates. The app uses broad Haryana sowing windows, a seasonal rainfall comparison and, for the current sowing month, a three-day forecast check. Water-intensive choices get lower priority when groundwater is stressed or deep and no usable water has been specified. The project weights and month windows are heuristics for screening. Verify variety, irrigation, soil and planting dates locally.

Jind soil context is a district-level sandy loam to loam range from [Jind district study, section 2.6.3](https://www.scribd.com/document/391285218/Thesis-Comparative-Chemometric-Studies-of-Water-Quality-Parameters-of-Drinking-Underground-Water-of-Rural-Urban-Areas-of-District-Jind-Haryana). Measured inputs override this general preference. [CGWB Haryana groundwater assessment](https://www.cgwb.gov.in/cgwbpnm/public/uploads/documents/17482405812007285853file.pdf) provides the June 2023 depth below ground for the eight Jind blocks and district average, and 2024 resource classification for covered Haryana blocks. Check the selected block after a town lookup. A block reading does not measure a particular farm well. Other districts may have no soil or groundwater data. See also [FAO crop water ranges](https://www.fao.org/4/s2022e/s2022e07.htm), [agricultural calendar, Appendix V](https://nccd.gov.in/uploads/Agricultural_Statistics_at_a_Glance_2023_64c3ac54bf.pdf) and [ICAR Rabi advisory](https://www.icar.gov.in/sites/default/files/2022-09/Rabi-Agro-Advisory-2021-22_0.pdf). The report assistant summarizes the current shortlist.

Fertilizer doses and crop stage references are stored in the project. Use a soil test and local agronomist to confirm stage, variety, timing and quantity. Soil and groundwater context is historical and may be missing for some locations. The planner is a decision aid. It cannot measure an individual field or guarantee yield.

## Configuration and privacy

The setup server binds to a loopback address with a one-time path and checks the request origin. It closes after finishing. The local settings file is plain text under your OS user profile at `%USERPROFILE%\.crop-sathi\services.env` on Windows or `~/.crop-sathi/services.env` on macOS and Linux. Protect that user account and file. Avoid sharing it, the setup URL, private screenshots or database exports. Public price history is in `prices.sqlite` in the same folder.

For manual configuration see `server/.env.example`. Environment variables override saved settings, followed by server/.env. Use one credential source and restart after changes. CROP_SATHI_DATA_DIR selects another private settings directory. ADMIN_KEY can be set to enable the protected feedback endpoint. Do not expose any credential in frontend code or a VITE_ variable.

When the host cannot retrieve a forecast, the browser requests it directly from Open-Meteo with the selected coordinates, without account credentials. Both paths validate the same seven dates in Indian time. A failed forecast never produces placeholder temperatures or rainfall.

Render builds the app with `npm ci --include=dev && npm run build` and starts `node server/index.js`. A successful Verify service check in `/api/health` only confirms read access. Check Twilio Verify logs for delivery status. Use production secrets, NODE_ENV=production, REQUIRE_SMS=true for verified mobile signups, a restricted database user and network policy, persistent storage for price history, backups and SMS spending limits. Configure the proxy to preserve the original Host. Check provider terms and privacy requirements before public or commercial use.

## Development and tests

- `npm run server` starts the API on port 5000. Run `npm run dev` in a second terminal for the Vite proxy. Use npm start to test the single-server build and service worker.
- `npm run doctor` tests configured connections without sending OTPs. GET /api/health checks MongoDB and reports configuration flags. Those flags alone cannot confirm external service delivery.
- `npm run lint`, `npm test`, `npm run build` and `npm run test:browser` check code, server behavior and the built UI. The browser suite builds first and uses installed Edge on Windows or Chrome elsewhere. Set BROWSER_BIN for another Chromium executable.
- Automated tests use a disposable local mongod. The first test run downloads a MongoDB binary if needed. You can point MONGOMS_SYSTEM_BINARY at an installed compatible mongod executable. Tests isolate accounts and simulate external service responses where needed. Test-only data is never loaded by the application.
- The browser checks cover the setup form, invalid keys, signup, remember-me after closing the browser, password errors, OTP controls, account changes, crops, diary records, logout and offline use. The restart test also starts a second Node process against the same temporary MongoDB.
- `npm audit` and `npm --prefix server audit` check the two dependency trees. GitHub Actions runs clean install, lint and both test suites.

The frontend lives in src/. API routes live in server/routes/. Server integrations, validation, account storage and weather logic live in server/utils/. Server data contains the local agronomic and geography references.
