// The private review server exposes only the files the guest page uses.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.argv[2] ?? 4327);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Choose a port between 1 and 65535.');
}

const files = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/invitation.css', 'text/css; charset=utf-8'],
  ['/invitation.js', 'text/javascript; charset=utf-8'],
  ['/wedding.ics', 'text/calendar; charset=utf-8'],
  ['/art/names.svg', 'image/svg+xml'],
  ['/art/lake.png', 'image/png'],
  ['/art/lake-portrait.png', 'image/png'],
  ['/art/terrace.png', 'image/png'],
  ['/art/envelope.png', 'image/png'],
]);

const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const file = path === '/' ? '/index.html' : path;
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  if (!files.has(file) || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(new URL('./public' + file, import.meta.url));
    response.writeHead(200, { 'Content-Type': files.get(file), 'Content-Length': bytes.length });
    response.end(request.method === 'HEAD' ? undefined : bytes);
  } catch {
    response.writeHead(500).end('Missing preview file');
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port in use. Try node serve.mjs ' + (port + 1) : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log('Lotus at Dusk  http://127.0.0.1:' + port + '/'));
