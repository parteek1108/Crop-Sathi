import { MongoMemoryServer } from 'mongodb-memory-server-core';
export async function isolatedMongo() {
  // Start a genuine, isolated mongod. Never run tests against a developer's Atlas credentials.
  const args = ['--wiredTigerCacheSizeGB', '0.25'];
  if (process.platform !== 'win32') args.push('--nounixsocket');
  const instance = await MongoMemoryServer.create({
    binary: { version: '7.0.24' },
    instance: { args },
  });
  process.env.MONGODB_URI = instance.getUri();
  process.env.CROP_SATHI_TEST_ENV = 'yes';
  for (const k of Object.keys(process.env)) if (k.startsWith('TWILIO_')) delete process.env[k];
  return instance;
}
