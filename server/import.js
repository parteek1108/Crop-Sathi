import { client, importLegacy } from './utils/store.js';
try {
  const counts = await importLegacy(new URL('./storage/db.json', import.meta.url));
  console.log(
    'Imported accounts:',
    counts.imported,
    'Skipped duplicate or invalid:',
    counts.skipped,
    'New feedback:',
    counts.messages,
  );
} catch {
  console.error(
    'Check server/storage/db.json and database access. Existing accounts stay intact. Re-running is safe.',
  );
  process.exitCode = 1;
} finally {
  await client.close();
}
