import { loadMusic, musicTrack } from './soundtrack';
import type { Invitation } from '../../core/invitations';
import { saveFile } from './files';
import { duration } from './duration';

function recorderType() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return '';
  return ['video/mp4','video/webm;codecs=vp8','video/webm'].find(type=>MediaRecorder.isTypeSupported(type)) ?? '';
}

export function canRecord() {
  return typeof VideoEncoder !== 'undefined' || !!recorderType();
}

type RenderFrame = (time: number) => void;
const fps = 24;


// Explicit frame timestamps keep the film smooth even when rendering takes longer than playback.
export async function encode(surface: HTMLCanvasElement, frame: RenderFrame, signal: AbortSignal, music?: string, bitrate = 5_000_000, seconds:number = duration) {
  const { canEncodeVideo, CanvasSource, BufferTarget, Output, Mp4OutputFormat } = await import('mediabunny');
  const { width, height } = surface;
  if (!await canEncodeVideo('avc',{width,height,bitrate})) return;
  const target = new BufferTarget();
  const output = new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target});
  const source = new CanvasSource(surface,{codec:'avc',bitrate});
  output.addVideoTrack(source,{frameRate:fps});
  const score=music ? await musicTrack(music,signal) : undefined;
  if (score) output.addAudioTrack(score.source);
  await output.start();
  try {
    for (let i=0; i<seconds*fps; i++) {
      signal.throwIfAborted();
      frame(i/fps);
      await source.add(i/fps,1/fps);
      await score?.writeUntil((i+1)/fps);
      if (i%6===0) await new Promise(resolve=>setTimeout(resolve,0));
    }
    source.close();
    score?.source.close();
    await output.finalize();
    return new Blob([target.buffer!],{type:'video/mp4'});
  } finally {
    if (output.state==='started') await output.cancel();
  }
}

export async function capture(surface: HTMLCanvasElement, frame: RenderFrame, signal: AbortSignal, music?: string, seconds:number=duration) {
  const type = recorderType();
  if (!type) throw Error('This browser cannot export video. Try Chrome or Edge.');
  const stream = surface.captureStream(fps);
  let audio: AudioContext | undefined;
  let player: AudioBufferSourceNode | undefined;
  try {
    if (music) {
      audio=new AudioContext();
      await audio.resume();
      const destination=audio.createMediaStreamDestination();
      player=audio.createBufferSource();
      player.buffer=await audio.decodeAudioData(await loadMusic(music,signal));
      player.connect(destination);
      stream.addTrack(destination.stream.getAudioTracks()[0]);
    }
    signal.throwIfAborted();
    const recorder = new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5_000_000});
    const parts:Blob[] = [];
    await new Promise<void>((resolve,reject)=>{
      let id=0;
      const stop=()=>{
        cancelAnimationFrame(id);
        if (recorder.state!=='inactive') recorder.stop();
      };
      recorder.ondataavailable=e=>{ if(e.data.size) parts.push(e.data); };
      recorder.onerror=()=>{ stop(); reject(Error('Video recording failed.')); };
      recorder.onstop=()=>{ signal.removeEventListener('abort',stop); resolve(); };
      frame(0);
      recorder.start();
      player?.start();
      signal.addEventListener('abort',stop,{once:true});
      const start=performance.now();
      const render=(now:number)=>{
        const t=Math.max(0,(now-start)/1000);
        try {
          frame(Math.min(seconds,t));
          if(t>=seconds) stop(); else id=requestAnimationFrame(render);
        } catch (error) { stop(); reject(error); }
      };
      id=requestAnimationFrame(render);
    });
    signal.throwIfAborted();
    if (!parts.length) throw Error('Your browser did not record any frames.');
    return new Blob(parts,{type});
  } finally {
    await audio?.close();
    stream.getTracks().forEach(track=>track.stop());
  }
}

export async function recordOpening(card: Invitation, signal: AbortSignal, progress: (value:number)=>void) {
  const { makeFilm } = await import('./film');
  signal.throwIfAborted();
  const surface=document.createElement('canvas');
  surface.width=720;
  surface.height=1280;
  const film=await makeFilm(surface,card);
  try {
    const render=(time:number)=>{
      film.frame(time);
      progress(Math.floor(time*100/duration));
    };
    signal.throwIfAborted();
    const music=card.music ? card.template : undefined;
    let video: Blob | undefined;
    if (typeof VideoEncoder !== 'undefined') video=await encode(surface,render,signal,music);
    signal.throwIfAborted();
    video ??= await capture(surface,render,signal,music);
    if (!signal.aborted) saveFile(video,video.type.includes('webm')?'invitation.webm':'invitation.mp4');
  } finally {
    film.dispose();
  }
}
