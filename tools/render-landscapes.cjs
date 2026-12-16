// Run from the repository root with Chrome, playwright-core, esbuild and FFmpeg.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const esbuild = require('esbuild');

async function render() {
  const proofs = '.verify/landscapes/';
  fs.mkdirSync(proofs,{recursive:true});
  const css = fs.readFileSync('src/styles/typography.css','utf8').split('@layer')[0]
    .replace(/\.\.\/\.\.\/node_modules\/([^"]+)/g,(_,path)=>
      'data:font/woff2;base64,'+fs.readFileSync('node_modules/'+path).toString('base64'));
  const script = esbuild.buildSync({
    bundle:true, write:false, platform:'browser',
    stdin:{resolveDir:process.cwd(), contents:`
      import {sample} from './src/app/core/invitations';
      import {illustratedScene} from './src/app/shared/experience/landscapes';
      import {renderCard} from './src/app/shared/experience/files';
      import {makeFilm} from './src/app/shared/experience/film';
      import {encode} from './src/app/shared/experience/record';

      const webp = canvas=>canvas.toDataURL('image/webp',.95).split(',')[1];
      window.paper = id=>{
        const {theme} = sample(id);
        const canvas=document.createElement('canvas');
        canvas.width=1200;
        canvas.height=1800;
        const ctx=canvas.getContext('2d');
        ctx.scale(1200/540,1800/960);
        illustratedScene(theme)(ctx,7.5);
        return {theme,data:webp(canvas)};
      };
      window.movie = async ({id,proof})=>{
        const card=sample(id);
        const canvas=document.createElement('canvas');
        canvas.width=720;
        canvas.height=1280;
        const film=await makeFilm(canvas,card);
        try {
          const frames=[0,3.6,7.5,12.6,17].map(t=>{
            film.frame(t);
            return webp(canvas);
          });
          const paper=webp(await renderCard(card));
          if(proof) return {frames,paper};
          const blob=await encode(canvas,film.frame,new AbortController().signal,id,2800000);
          if(!blob) throw Error('Chrome cannot encode AVC');
          const video=await new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.onerror=reject;
            reader.readAsDataURL(blob);
          });
          return {frames,paper,video};
        } finally { film.dispose(); }
      };`}
  }).outputFiles[0].text;
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const save=(file,base64)=>fs.writeFileSync(file,Buffer.from(base64,'base64'));
  const proof=process.argv.includes('--proof');
  try {
    const page=await browser.newPage();
    await page.route('**/*',route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/') return route.fulfill({contentType:'text/html',body:'<style>'+css+'</style>'});
      if(/^\/assets\/(images|music)\/[a-z-]+\.(webp|m4a)$/.test(path)) return route.fulfill({path:'src'+path});
      return route.abort();
    });
    await page.goto('http://127.0.0.1/');
    await page.addScriptTag({content:script});
    const selection=process.argv.slice(2).filter(arg=>!arg.startsWith('--'));
    for(const id of ['petals-on-pichola','lemon-tide','eight-stars-at-dusk','midnight-vows','birthday']) {
      if(selection.length && !selection.includes(id)) continue;
      if(id!=='midnight-vows' && id!=='birthday') {
        const {theme,data}=await page.evaluate(id=>window.paper(id),id);
        save('src/assets/images/'+theme+'.webp',data);
      }
      const {frames,paper,video}=await page.evaluate(opts=>window.movie(opts),{id,proof});
      frames.forEach((frame,i)=>save(proofs+id+'-'+i+'.webp',frame));
      save(proofs+id+'-card.webp',paper);
      const target='src/assets/videos/'+id;
      if(!proof) {
        save(target+'.webp',frames[2]);
        save(target+'.mp4',video);
        execFileSync(process.env.FFMPEG || 'ffmpeg',['-v','error','-y','-i',target+'.mp4','-an',
          '-t','9','-vf','scale=288:512:flags=lanczos,fps=24','-c:v','libx264','-crf','20',
          '-pix_fmt','yuv420p','-movflags','+faststart',target+'-intro.mp4']);
      }
      console.log(id,proof?'proof ready':'samples ready');
    }
  } finally { await browser.close(); }
}
render().catch(err=>{console.error(err);process.exitCode=1});
