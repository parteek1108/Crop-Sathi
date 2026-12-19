import '../loadEnv.js';
const sid = (prefix, s) => new RegExp('^' + prefix + '[a-f0-9]{32}$', 'i').test(s || '');
const valid = (s) => typeof s === 'string' && s.length >= 12 && !/\s/.test(s);
let access;
export function credentialType(env = process.env) {
  if (env.TWILIO_CLIENT_ID || env.TWILIO_CLIENT_SECRET) return 'oauth';
  if (env.TWILIO_API_KEY || env.TWILIO_API_SECRET) return 'api';
  return 'account';
}
export function smsMode(env = process.env) {
  const type = credentialType(env);
  const service = env.TWILIO_VERIFY_SERVICE_SID;
  if (
    type === 'account' &&
    !env.TWILIO_ACCOUNT_SID &&
    !env.TWILIO_AUTH_TOKEN &&
    !service &&
    env.REQUIRE_SMS !== 'true'
  )
    return 'off';
  if (!sid('VA', service)) return 'incomplete';
  const ready =
    type === 'oauth'
      ? valid(env.TWILIO_CLIENT_ID) && valid(env.TWILIO_CLIENT_SECRET)
      : type === 'api'
        ? sid('SK', env.TWILIO_API_KEY) && valid(env.TWILIO_API_SECRET)
        : sid('AC', env.TWILIO_ACCOUNT_SID) && valid(env.TWILIO_AUTH_TOKEN);
  return ready ? 'ready' : 'incomplete';
}
async function authorization(env) {
  const type = credentialType(env);
  if (type === 'oauth') {
    if (env === process.env && access?.id === env.TWILIO_CLIENT_ID && access.expires > Date.now())
      return access.value;
    const r = await fetch('https://oauth.twilio.com/v2/token', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: env.TWILIO_CLIENT_ID,
        client_secret: env.TWILIO_CLIENT_SECRET,
      }),
    });
    if (!r.ok) throw Error('OAuth rejected');
    const result = await r.json();
    if (!result.access_token || result.token_type?.toLowerCase() !== 'bearer')
      throw Error('OAuth rejected');
    access = {
      id: env.TWILIO_CLIENT_ID,
      value: 'Bearer ' + result.access_token,
      expires: Date.now() + Math.max(0, Number(result.expires_in || 0) - 60) * 1000,
    };
    return access.value;
  }
  const [key, secret] =
    type === 'api'
      ? [env.TWILIO_API_KEY, env.TWILIO_API_SECRET]
      : [env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN];
  return 'Basic ' + Buffer.from(key + ':' + secret).toString('base64');
}
export async function verifyRequest(endpoint = '', params, env = process.env) {
  if (smsMode(env) !== 'ready') throw Error('Incomplete credentials');
  const service = env.TWILIO_VERIFY_SERVICE_SID;
  const response = await fetch(
    'https://verify.twilio.com/v2/Services/' + service + (endpoint ? '/' + endpoint : ''),
    {
      method: endpoint ? 'POST' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      headers: { Authorization: await authorization(env) },
      body: params ? new URLSearchParams(params) : undefined,
    },
  );
  if (response.status === 401) access = undefined;
  if (endpoint === 'VerificationCheck' && response.status === 404) return {};
  if (!response.ok) {
    // Provider messages and URLs can contain the recipient. Retain numeric codes only.
    const body = await response.json().catch(() => null);
    const code = Number.isInteger(body?.code) ? body.code : null;
    throw Object.assign(Error('Twilio HTTP ' + response.status), {
      providerStatus: response.status,
      providerCode: code,
    });
  }
  return response.json();
}
export async function checkService(env = process.env) {
  const r = await verifyRequest('', undefined, env);
  if (
    r.sid !== env.TWILIO_VERIFY_SERVICE_SID ||
    (env.TWILIO_ACCOUNT_SID && r.account_sid !== env.TWILIO_ACCOUNT_SID)
  )
    throw Error('Service mismatch');
  return 'Verify service accessible. Use the app to confirm SMS delivery.';
}

export function smsFailure(error) {
  const code = error?.providerCode;
  const status = error?.providerStatus;
  if (status === 429 || [20429, 60202, 60203, 60207, 60212, 60245].includes(code))
    return 'sms_limit';
  if (code === 21608) return 'sms_trial';
  if ([60238, 60410, 21408, 60223, 21612].includes(code)) return 'sms_blocked';
  if ([21211, 21614, 60205].includes(code)) return 'sms_number';
  if ([401, 403, 404].includes(status) || code === 20003) return 'sms_config';
  return 'sms_unavailable';
}
