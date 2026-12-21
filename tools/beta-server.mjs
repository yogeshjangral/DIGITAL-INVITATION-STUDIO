import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { once } from 'node:events';
import assets from './check-assets.cjs';

if (!parentPort || process.env.STUDIO_BETA !== '1') throw Error('Start with npm run beta:local');
const { api, startPublicationClock } = await import('../server/api.mjs');
const { store } = await import('../server/store.mjs');
const root = workerData.journey ? 'out-tsc/journey/browser' : 'dist/studio/browser';
const files = new Map(assets.walk(root).map(file => [file.slice(root.length), file]));
if (!files.has('/index.html')) throw Error(workerData.journey ? 'Run npm run build:journey first' : 'Build the review app first');
const types = {
  '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg',
  '.woff2':'font/woff2', '.mp4':'video/mp4', '.mp3':'audio/mpeg', '.txt':'text/plain'
};
let handleApi=api;
const server = createServer((req, res) => {
  if (req.headers.host !== host || !req.url.startsWith('/') || req.url.startsWith('//')) {
    return res.writeHead(400).end();
  }
  let path;
  try { path = new URL(req.url, origin).pathname; }
  catch { return res.writeHead(400).end(); }
  if (path.startsWith('/api/')) return handleApi(req, res);
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  const file = files.get(path) ?? (!extname(path) && files.get('/index.html'));
  if (!file) return res.writeHead(404).end();
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
  // Chrome requests individual byte ranges when seeking in the sample movies.
  let range;
  if (['.mp4','.mp3'].includes(extname(file))) {
    const size=statSync(file,{throwIfNoEntry:false})?.size;
    if (size===undefined) return res.writeHead(404).end();
    res.setHeader('Accept-Ranges','bytes');
    res.setHeader('Content-Length',size);
    const match=req.method==='GET' && /^bytes=(\d*)-(\d*)$/i.exec(req.headers.range ?? '');
    if (match && (match[1] || match[2])) {
      const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
      const end=match[1] && match[2]?Math.min(size-1,Number(match[2])):size-1;
      if (start>end) {
        res.setHeader('Content-Length',0);
        return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
      }
      range={start,end};
      res.statusCode=206;
      res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);
      res.setHeader('Content-Length',end-start+1);
    }
    if (req.method==='HEAD') return res.end();
  }
  const stream = createReadStream(file,range);
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy()).pipe(res);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const host = '127.0.0.1:' + server.address().port;
const origin = 'http://' + host;
if (workerData.journey && workerData.accountJourney) {
  const {accountJourney}=await import('./account-journey.mjs');
  handleApi=await accountJourney(store,origin,parentPort,workerData.staff);
}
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
