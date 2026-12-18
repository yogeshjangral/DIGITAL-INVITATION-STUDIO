import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { extname } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { once } from 'node:events';
import assets from './check-assets.cjs';

if (!parentPort || process.env.STUDIO_BETA !== '1') throw Error('Start with npm run beta:local');
const { api, startPublicationClock } = await import('../server/api.mjs');
const { store } = await import('../server/store.mjs');
const root = 'dist/studio/browser';
const files = new Map(assets.walk(root).map(file => [file.slice(root.length), file]));
if (!files.has('/index.html')) throw Error('Build the review app first');
const types = {
  '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg',
  '.woff2':'font/woff2', '.mp4':'video/mp4', '.mp3':'audio/mpeg', '.txt':'text/plain'
};
const server = createServer((req, res) => {
  if (req.headers.host !== host || !req.url.startsWith('/') || req.url.startsWith('//')) {
    return res.writeHead(400).end();
  }
  let path;
  try { path = new URL(req.url, origin).pathname; }
  catch { return res.writeHead(400).end(); }
  if (path.startsWith('/api/')) return api(req, res);
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  const file = files.get(path) ?? (!extname(path) && files.get('/index.html'));
  if (!file) return res.writeHead(404).end();
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
  const stream = createReadStream(file);
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy()).pipe(res);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const host = '127.0.0.1:' + server.address().port;
const origin = 'http://' + host;
const stop = startPublicationClock();
try {
  if (workerData.mode === 'serve') {
    parentPort.postMessage({ origin });
    await once(parentPort, 'message');
    parentPort.postMessage(true);
  } else {
    const { rehearse } = await import('./beta-check.mjs');
    parentPort.postMessage(await rehearse(origin, workerData));
  }
} finally {
  stop();
  await new Promise(resolve => server.close(resolve));
  await store.close();
}
