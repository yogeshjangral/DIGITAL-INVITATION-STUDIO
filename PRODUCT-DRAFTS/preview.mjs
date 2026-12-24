import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {extname,join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const types={
  '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml',
  '.ics':'text/calendar; charset=utf-8',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp',
  '.avif':'image/avif','.gif':'image/gif','.woff2':'font/woff2','.mp3':'audio/mpeg',
  '.webm':'video/webm','.mp4':'video/mp4','.glb':'model/gltf-binary'
};

export async function preview(parent,id) {
  if(!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
    throw Error('Use node PRODUCT-DRAFTS/preview.mjs <lowercase-slug>');
  const root=join(await realpath(parent),id,'public');
  if(await realpath(root)!==root) throw Error('Use a local public folder without links.');
  const server=createServer(async(req,res)=>{
    try {
      if(!['HEAD','GET'].includes(req.method) || req.headers.host!=='127.0.0.1:'+server.address().port)
        return res.writeHead(403).end();
      const path=decodeURIComponent(req.url.split('?')[0]);
      const parts=(path==='/'?'/index.html':path).slice(1).split('/');
      if(parts.some(p=>!p || p.startsWith('.') || /[\\:]/.test(p))) throw Error();
      const file=await realpath(join(root,...parts));
      const type=types[extname(file).toLowerCase()];
      if(!type || !file.startsWith(root+sep)) throw Error();
      const body=await readFile(file);
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"});
      res.end(req.method==='HEAD'?undefined:body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  return server;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=await preview(fileURLToPath(new URL('.',import.meta.url)),process.argv[2]);
  console.log('Draft preview http://127.0.0.1:'+server.address().port+'/');
}
