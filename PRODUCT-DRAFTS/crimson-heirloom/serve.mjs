// Standalone local preview server for Crimson Heirloom. Exposes only public guest files on loopback.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.argv[2] ?? 4355);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Choose a port between 1 and 65535.');
}

const publicRoot = fileURLToPath(new URL('./public', import.meta.url));
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.ics', 'text/calendar; charset=utf-8'],
]);

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' data: blob:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'",
  );
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405).end();
    return;
  }
  try {
    const rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const safeRel = (rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, ''));
    const parts = safeRel.split('/');
    if (parts.some(p => !p || p.startsWith('.') || /[\\:]/.test(p))) {
      res.writeHead(404).end();
      return;
    }
    const target = join(publicRoot, ...parts);
    const type = mime.get(extname(target).toLowerCase());
    if (!type || !target.startsWith(publicRoot + sep)) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(target);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
});

server.on('error', err => {
  console.error(err.code === 'EADDRINUSE' ? 'Port in use. Try: node serve.mjs ' + (port + 1) : err.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('Crimson Heirloom  http://127.0.0.1:' + port + '/');
});
