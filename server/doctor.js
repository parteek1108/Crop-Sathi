import './loadEnv.js';
import { databaseCheck, mandiCheck, smsCheck } from './utils/checks.js';
import { readForecast } from './utils/forecast.js';
import { climate } from './utils/climate.js';
import { mirror } from './utils/marketMirror.js';
import { smsMode } from './utils/twilio.js';
const env = process.env;
console.log(
  'Crop Sathi | Connection checks. MongoDB uses a temporary record. No SMS will be sent.',
);
async function check(label, fn) {
  try {
    console.log('OK   ', label, '-', await fn());
  } catch (e) {
    console.log('CHECK', label, '-', e.safe || 'Check the network or service response.');
    process.exitCode = 1;
  }
}
const jobs = [
  check('Database', () => databaseCheck(env.MONGODB_URI)),
  check('Weather', async () => {
    const r = await readForecast(29.31577, 76.31502);
    return 'Jind, ' + r.data.length + ' days from ' + r.data[0].date;
  }),
  check('Crop history', async () => {
    const r = await climate(29.31577, 76.31502, 12);
    return r.rows.length + ' complete seasons';
  }),
];
if (env.DATA_GOV_IN_API_KEY)
  jobs.push(check('Direct mandi feed', () => mandiCheck(env.DATA_GOV_IN_API_KEY)));
else {
  console.log('SETUP Direct mandi feed - npm run setup');
  jobs.push(
    check('Public mandi copy', async () => {
      const r = await mirror('Haryana', 'All');
      return r.records.length + ' Haryana rows, check dates';
    }),
  );
}
if (smsMode() === 'off') console.log('SETUP SMS login - npm run setup');
else jobs.push(check('Twilio Verify', () => smsCheck(env)));
await Promise.all(jobs);
