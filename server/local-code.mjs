import { localMessage } from './local-auth.mjs';

const challenge = process.argv[2];
if (process.argv.length !== 3 || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(challenge)) {
  console.error('Use Copy command on the verification page and paste the entire command.');
  process.exitCode = 1;
} else {
  try {
    const message = localMessage(challenge);
    console.log('Local simulation only. ' + message.purpose + ' code: ' + message.code);
  } catch {
    console.error('No current local code in this terminal. Request a fresh code and copy the newest command.');
    console.error('For port 4200, use a project terminal with the same STUDIO_AUTH_DIR setting as the API.');
    console.error('For beta:local, paste the latest command into the same terminal running the beta and press Enter.');
    process.exitCode = 1;
  }
}
