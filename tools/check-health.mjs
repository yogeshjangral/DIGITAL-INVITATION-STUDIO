import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Only the two local API ports and the temporary beta server are intended targets.
export async function localHealth(port) {
  if (!Number.isInteger(port) || port<1 || port>65535) throw Error('Invalid local port');
  async function check(name) {
    try {
      const response=await fetch('http://127.0.0.1:'+port+'/api/health/'+name,{
        redirect:'error',signal:AbortSignal.timeout(3500)
      });
      if (!response.ok || response.headers.get('cache-control')!=='no-store' ||
          response.headers.has('set-cookie')) return false;
      const value=await response.json();
      return value.status===name && Object.keys(value).length===1;
    } catch { return false; }
  }
  const [live,ready]=await Promise.all([check('live'),check('ready')]);
  return {live,ready};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const args=process.argv.slice(2);
  if (args.length>1 || (args.length && args[0]!=='--postgres')) throw Error('Use --postgres or no arguments.');
  const result=await localHealth(args.length?4318:4317);
  console.log(JSON.stringify(result));
  if (!result.live || !result.ready) process.exitCode=1;
}
