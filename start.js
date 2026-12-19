import process from 'node:process';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import app from './server/index.js';

const server = createServer(app);
async function listen(port) {
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
}
try {
  await listen(Number(process.env.PORT || 8080));
} catch (err) {
  if (err.code !== 'EADDRINUSE') throw err;
  await listen(0);
}
const url = 'http://127.0.0.1:' + server.address().port + '/';
console.log('Crop Sathi is ready. Keep this terminal open.\nLocal URL  ' + url);
if (process.platform === 'win32' && process.env.BROWSER !== 'none') {
  const proc = spawn('explorer.exe', [url], {
    stdio: 'ignore',
    detached: true,
  });
  proc.on('error', () => console.log('Open the Local URL above in your browser.'));
  proc.unref();
}
