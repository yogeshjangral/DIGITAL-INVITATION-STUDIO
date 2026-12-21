import { localMessage } from './local-auth.mjs';
try {
  const message = localMessage(process.argv[2]);
  console.log('Local simulation only. ' + message.purpose + ' code: ' + message.code);
} catch {
  console.error('No current local code in this terminal. If using beta:local, paste the latest command into the same terminal running the beta and press Enter. If the code expired, request a new one and copy the new command.');
  process.exitCode = 1;
}
