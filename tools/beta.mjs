import '../server/local-runtime.mjs';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { createInterface } from 'node:readline';

const parent = resolve(tmpdir());
const root = mkdtempSync(join(parent, 'studio-beta-'));
const restore = join(root, 'restore');

// Each worker opens its own store. Never reuse a module holding the first connection.
async function run(mode, data, fixture) {
  let input, localMessage;
  if (mode === 'serve') {
    // Resolve only this disposable session's private code files.
    process.env.STUDIO_AUTH_DIR = data;
    ({ localMessage } = await import('../server/local-auth.mjs'));
  }
  const worker = new Worker(new URL('./beta-server.mjs', import.meta.url), {
    workerData: { mode, restore, fixture },
    env: { ...process.env, STUDIO_DATA: data, STUDIO_AUTH_DIR: data, STUDIO_DATABASE: 'sqlite',
      STUDIO_TEST_RATES: mode==='serve' ? process.env.STUDIO_TEST_RATES || ''
        : mode==='exercise' ? '10001,20002,333,4444' : '11111,20002,333,4444',
      STUDIO_BETA: '1', STUDIO_LOCAL_CODES: '1', STUDIO_COPYRIGHT_EMAIL: '' }
  });
  const stop = () => worker.postMessage('stop');
  if (mode === 'serve') process.once('SIGINT', stop);
  let result;
  worker.on('message', message => {
    if (message.origin) {
      console.log('Temporary local beta at ' + message.origin + ' — fictional data only. Ctrl+C to stop.');
      console.log('Paste the copied verification command here and press Enter. Type exit to stop.');
      input = createInterface({ input:process.stdin, terminal:false });
      input.on('line', line => {
        if (line.trim() === 'exit') return stop();
        // Treat pasted text as data. Never pass it to a shell.
        const match = /^node server\/local-code\.mjs ([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/.exec(line.trim());
        if (!match) return console.log('Paste the full command from Copy command.');
        try {
          const { purpose, code } = localMessage(match[1]);
          console.log('Local simulation only. ' + purpose + ' code: ' + code);
        } catch {
          console.log('No current code in this beta. Request a fresh code at ' + message.origin);
        }
      });
      console.log('Optional second PowerShell terminal setup:');
      console.log("$env:STUDIO_AUTH_DIR='" + root.replaceAll("'", "''") + "'");
    } else result = message;
  });
  try {
    const [code] = await once(worker, 'exit');
    if (code || !result) throw Error('Beta worker failed to finish');
    return result;
  } finally {
    input?.close();
    process.off('SIGINT', stop);
    await worker.terminate();
  }
}

try {
  if (process.argv[2] === '--serve') {
    await run('serve', root);
  } else {
    mkdirSync(restore);
    const fixture = await run('exercise', root);
    await run('verify', restore, fixture);
    console.log('Passed simulated gateway recovery, checkout, publication, account isolation and statement comparison after restore.');
  }
} finally {
  if (dirname(root) === parent && /^studio-beta-[a-zA-Z0-9]{6}$/.test(basename(root))) {
    rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  }
}
