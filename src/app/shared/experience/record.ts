import type { Invitation } from '../../core/invitations';
import { renderCard, saveFile } from './files';

export function recordingType() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return '';
  return ['video/webm;codecs=vp8','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type)) ?? '';
}

// Render a separate portrait scene so recording never captures the browser UI or guest information.
export async function recordOpening(card: Invitation, signal: AbortSignal, progress: (value:number)=>void) {
  const type=recordingType();
  if (!type) throw Error('Video recording is unavailable in this browser.');
  const { makeTheatre } = await import('./theatre');
  const still=await renderCard(card);
  if (signal.aborted) return;
  const surface=document.createElement('canvas'), stage=document.createElement('canvas');
  stage.width=surface.width=540;
  stage.height=surface.height=960;
  const ctx=surface.getContext('2d')!;
  const theatre=makeTheatre(stage,card.scene);
  const stream=surface.captureStream(30);
  try {
    const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:3500000});
    const parts:Blob[]=[];
    await new Promise<void>((resolve,reject)=>{
      let frame=0;
      const stop=()=>{
        cancelAnimationFrame(frame);
        if (recorder.state!=='inactive') recorder.stop();
      };
      signal.addEventListener('abort',stop,{once:true});
      recorder.ondataavailable=e=>{ if(e.data.size) parts.push(e.data); };
      recorder.onerror=()=>{ stop(); reject(Error('Video recording failed.')); };
      recorder.onstop=()=>{ signal.removeEventListener('abort',stop); resolve(); };
      theatre.frame(0);
      const start=performance.now();
      const render=(now:number)=>{
        const t=Math.max(0,(now-start)/1000);
        if(t<9) {
          theatre.frame(t);
          ctx.drawImage(stage,0,0);
          ctx.fillStyle='#fff3da';
          ctx.font='italic 500 55px "Cormorant Garamond"';
          ctx.textAlign='center';
          ctx.shadowColor='#310610';
          ctx.shadowBlur=12;
          if(t<2) ctx.fillText('You’re invited',270,490);
          if(t>4) ctx.fillText(card.names,270,855,475);
          ctx.shadowBlur=0;
        }
        if(t>8) {
          ctx.globalAlpha=Math.min(1,t-8);
          ctx.fillStyle='#481026';
          ctx.fillRect(0,0,540,960);
          ctx.drawImage(still,12,93,516,774);
          ctx.globalAlpha=1;
        }
        progress(Math.min(100,Math.floor(t*100/12)));
        if(t>=12) stop(); else frame=requestAnimationFrame(render);
      };
      recorder.start();
      frame=requestAnimationFrame(render);
    });
    if (!signal.aborted) {
      if (!parts.length) throw Error('Your browser did not record any frames.');
      saveFile(new Blob(parts,{type}), type.includes('webm')?'invitation.webm':'invitation.mp4');
    }
  } finally {
    stream.getTracks().forEach(track=>track.stop());
    theatre.dispose();
  }
}
