import dns from 'node:dns';
import { MongoClient } from 'mongodb';
import '../loadEnv.js';

// Atlas SRV lookups can fail on some local networks.
if (process.env.ATLAS_DNS !== 'system') dns.setServers(['8.8.8.8', '8.8.4.4']);

export function mongoHint(err) {
  const details = [err?.code, err?.message, err?.cause?.code].join(' ');
  if (!process.env.MONGODB_URI && err?.code === 'MISSING_URI')
    return 'Run npm run setup and enter your MongoDB URI.';
  if (/querySrv|queryTxt|ENOTFOUND|EAI_AGAIN|DNS/i.test(details))
    return 'DNS lookup failed. Check the Atlas hostname and DNS settings, then try again.';
  if (/Authentication failed|bad auth|^18 /i.test(details))
    return 'Check the database username and password. URL-encode special characters in the password.';
  if (/not authorized|^13 /i.test(details))
    return 'Give the database user readWrite on crop_sathi.';
  if (/parse|malformed|invalid|scheme|uri/i.test(details))
    return 'Check the MongoDB URI and encode special characters in the password.';
  return 'Could not reach MongoDB. Check Atlas Network Access for this computer, cluster status, DNS and internet.';
}
export async function openMongo(uri = process.env.MONGODB_URI) {
  if (!uri) throw Object.assign(Error('No MongoDB URI'), { code: 'MISSING_URI' });
  if (
    !/^mongodb(\+srv)?:\/\//.test(uri) ||
    /[\s<>]/.test(uri) ||
    /[?&](tls=false|ssl=false|tlsInsecure=true|tlsAllowInvalidCertificates=true|tlsAllowInvalidHostnames=true)(&|$)/i.test(
      uri,
    )
  )
    throw Error('Invalid MongoDB URI');
  const client = new MongoClient(uri, {
    appName: 'CropSathi',
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 9000,
    maxPoolSize: 12,
    ignoreUndefined: true,
  });
  try {
    await client.connect();
    const db = client.db('crop_sathi');
    await db.command({ ping: 1 });
    return { client, db };
  } catch (e) {
    await client.close();
    throw e;
  }
}
export async function connectApp() {
  let connection;
  try {
    connection = await openMongo();
    const { db } = connection;
    await Promise.all([
      db.collection('users').createIndex({ phone: 1 }, { unique: true }),
      db.collection('usernameUsers').createIndex({ username: 1 }, { unique: true }),
      db.collection('entries').createIndex({ user_id: 1, day: -1, _id: -1 }),
      db.collection('sessions').createIndex({ user_id: 1 }),
      ...['sessions', 'challenges', 'attempts'].map((name) =>
        db.collection(name).createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
      ),
    ]);
    return connection;
  } catch (e) {
    await connection?.client.close();
    throw Error('MongoDB: ' + mongoHint(e));
  }
}
