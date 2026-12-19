import { mongoHint, openMongo } from './mongo.js';
import { smsMode, checkService } from './twilio.js';
import { randomUUID } from 'node:crypto';
function fail(safe) {
  throw Object.assign(Error(), { safe });
}

export async function databaseCheck(uri) {
  let connection;
  try {
    connection = await openMongo(uri);
    const probes = connection.db.collection('setup_checks');
    const _id = randomUUID();
    await probes.insertOne({ _id, createdAt: new Date() });
    try {
      if (!(await probes.findOne({ _id }))) throw Error('Read failed');
    } finally {
      await probes.deleteOne({ _id });
    }
    return 'MongoDB read and write passed on crop_sathi.';
  } catch (e) {
    fail(mongoHint(e));
  } finally {
    await connection?.client.close();
  }
}
export async function mandiCheck(key) {
  if (!/^[a-zA-Z0-9_-]{16,200}$/.test(key || ''))
    fail('Enter a data.gov.in API key, without the URL.');
  const params = new URLSearchParams({
    'api-key': key,
    format: 'json',
    limit: '500',
    offset: '0',
    'filters[state]': 'Haryana',
  });
  const r = await fetch(
    'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?' + params,
    { redirect: 'error', signal: AbortSignal.timeout(19000) },
  );
  if (r.status === 429) fail('Government API request limit reached. Try later.');
  if (!r.ok) fail('Government API returned HTTP ' + r.status + '. Check your access.');
  const json = await r.json();
  if (json.error || String(json.status).toLowerCase() === 'error' || !Array.isArray(json.records))
    fail('The government API did not accept the request. Check your key.');
  const rows = json.records.map((record) =>
    Object.fromEntries(
      Object.entries(record || {}).map(([k, v]) => [k.replaceAll(' ', '_').toLowerCase(), v]),
    ),
  );
  const valid = rows.filter(
    (row) =>
      String(row?.state).trim().toLowerCase() === 'haryana' &&
      row?.market &&
      row?.arrival_date &&
      Number(row?.modal_price) > 0,
  );
  if (json.records.length && !valid.length)
    fail('No matching Haryana price fields. Check the resource and try again.');
  const wheat = valid.filter((row) => String(row.commodity).toLowerCase() === 'wheat');
  return (
    'Government API connected. First page has ' +
    valid.length +
    ' Haryana reports, including ' +
    wheat.length +
    ' for wheat.'
  );
}
export async function smsCheck(config) {
  if (smsMode(config) !== 'ready')
    fail('Check the credential pair and the Verify Service SID starting with VA.');
  try {
    return await checkService(config);
  } catch (e) {
    if (e.message === 'Service mismatch') fail('The Verify service and account do not match.');
    if (e.message === 'OAuth rejected')
      fail(
        'Twilio rejected the OAuth Client ID or Client Secret. Use the matching pair from your OAuth App.',
      );
    if (e.message === 'Twilio HTTP 404')
      fail('Verify service was not found. Use the VA service SID in this account.');
    if (e.message === 'Twilio HTTP 403')
      fail('Check permission to read this Verify service, start verifications and check codes.');
    if (e.message === 'Twilio HTTP 401')
      fail('Twilio rejected the credential pair. Check the credential type and account.');
    fail('Could not reach Twilio Verify. Check network and service access.');
  }
}
