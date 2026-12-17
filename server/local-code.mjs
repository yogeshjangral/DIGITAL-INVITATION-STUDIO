import { localMessage } from './local-auth.mjs';
try {
  const message = localMessage(process.argv[2]);
  console.log('Local simulation only. ' + message.purpose + ' code: ' + message.code);
} catch {
  console.error('No current local code. Request another from the studio.');
  process.exitCode = 1;
}
