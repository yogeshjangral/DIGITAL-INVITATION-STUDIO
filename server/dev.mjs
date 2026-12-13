import { createServer } from 'node:http';
import { api } from './api.mjs';

const server = createServer(api);
server.listen(4317, '127.0.0.1', async () => {
  process.argv.splice(1, 1, 'ng', 'serve');
  await import('../node_modules/@angular/cli/bin/ng.js');
});
