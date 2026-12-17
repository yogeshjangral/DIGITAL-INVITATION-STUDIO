import { createServer } from 'node:http';
import { api } from './api.mjs';
import monitor from '../tools/rights-monitor.cjs';

const server = createServer(api);
const postgres=process.env.STUDIO_DATABASE==='postgres';
server.listen(postgres?4318:4317, '127.0.0.1', async () => {
  server.once('close',monitor.watch());
  process.argv.splice(1, 1, 'ng', 'serve');
  if(postgres) process.argv.push('--host','127.0.0.1','--port','4201','--proxy-config','server/postgres/proxy.json');
  await import('../node_modules/@angular/cli/bin/ng.js');
});
