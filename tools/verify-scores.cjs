// Original score, 12 bars of 3/4 at 120 bpm. One bar every 1.5 seconds.
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const rate=48000, frames=rate*18, tau=2*Math.PI;
const bin=process.env.FFMPEG || 'ffmpeg';
const output='out-tsc/score-check/';
fs.mkdirSync(output,{recursive:true});
for(const birthday of [false,true]){
 const L=new Float32Array(frames),R=new Float32Array(frames);
 function note(beat,pitch,velocity,kind,pan=0,seconds=2.8) {
  const start=Math.floor(beat*rate*.5);
  const w=440*Math.pow(2,(pitch-69)/12)*tau;
  const count=Math.min(frames-start,Math.round(rate*seconds));
  const {sin,exp}=Math;
  for(let i=0;i<count;i++){
   const t=i/rate, x=w*t;
   let a=0;
   if(kind==='piano'){
    const attack=(1-exp(-220*t))*exp(-t*(.93+pitch/110));
    a=attack*((sin(x)+.49*sin(x*1.0018))*.68+
      .46*sin(2.0004*x)*exp(-t*2)+.22*sin(3.002*x)*exp(-t*3)+.106*sin(4.006*x)*exp(-t*4)+.07*sin(6.016*x)*exp(-t*7));
   }else if(kind==='strings'){
    const v=.125*sin(t*tau*4.71+pitch);
    const envelope=(1-exp(-t*3.8))*Math.min(1,(seconds-t)*1.8);
    a=envelope*(.43*sin(x+v)+.36*sin(x*1.004-v)+.32*sin(x*.997+v)+.27*sin(x*2+v)+.14*sin(x*3)+.07*sin(x*5-v));
   }else{
    a=(1-exp(-130*t))*exp(-2.3*t)*(sin(x)+.31*sin(x*2.005)+.23*sin(x*3.973)*exp(-t*3));
   }
   const value=a*velocity*Math.min(1,(count-i)/(rate*.12));
   L[start+i]+=value*(1-pan);R[start+i]+=value*(1+pan);
  }
 }
 const measures=[
  [38,57,62,66,69],[33,57,61,64,69],[35,54,59,62,66],
  [31,55,59,62,69],[38,54,57,62,66],[33,52,57,61,64],
  [35,54,59,62,66],[30,54,57,61,66],[31,55,59,62,67],
  [40,55,59,64,67],[33,52,57,61,64],[38,54,57,62,66]
 ];
 const theme=birthday?
 [[74,78,81],[76,73,69],[71,74,78],[79,78,74],[81,78,74],[76,null,73],
 [78,76,74],[73,69,null],[71,74,79],[83,81,79],[76,73,69],[74,null,null]]:
 [[78,null,76],[73,null,69],[71,74,78],[81,null,79],[78,null,74],[76,73,69],
 [74,null,76],[78,null,73],[71,74,79],[83,null,81],[76,73,69],[74,null,null]];
 measures.forEach(([bass,...chord],bar)=>{
  const at=bar*3;
  note(at,bass,.22,'piano',-.17);
  note(at+.025,bass+12,.12,'piano',-.22);
  chord.slice(0,3).forEach((p,j)=>note(at,p-12,.062+(bar>1?.023:0),'strings',[-.43,.23,.48][j],2.08));
  if (bar<11) [0,1,2,3,2].forEach((k,j)=>note(at+.48+j*.502,chord[k],.103-j*.009,'piano',.21));
  theme[bar].forEach((p,j)=>{
   if(!p)return;
   note(at+j+.021,p,j===0?.235:.17,'piano',.06);
   if (birthday||j===0) note(at+j+.038,p+12,birthday?.054:.026,'bell',.35,2);
  });
  if([0,2,5,8,11].includes(bar)) chord.forEach((p,i)=>note(at+i*.164,p+24,.045,'bell',-.42+i*.24,1.85));
 });
 // A short stereo room with cross reflections and a soft tail.
 const pcm=Buffer.alloc(frames*8);
 for(let i=0;i<frames;i++){
   if(i>16273) {
     L[i]+=.22*R[i-8751]+.13*L[i-16273]+.077*R[i-3572];
     R[i]+=.23*L[i-9143]+.12*R[i-15121]+.073*L[i-3971];
   }
   const fade=Math.min(1,(frames-i)/rate/.87);
   pcm.writeFloatLE(.88*Math.tanh(1.39*L[i])*fade,i*8);
   pcm.writeFloatLE(.88*Math.tanh(1.39*R[i])*fade,i*8+4);
 }
 const file=(birthday?'candlelight':'waltz')+'.m4a';
 const path=output+file;
 execFileSync(bin,['-loglevel','error','-y','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-c:a','aac','-b:a','160k','-movflags','+faststart',path],{input:pcm});
 if(!fs.readFileSync(path).equals(fs.readFileSync('src/assets/music/'+file))) {
   throw Error(file+' differs. Verify the encoder version and source before replacing the file.');
 }
 console.log(file+' matched the local score byte for byte.');
}
