import { paintCollection } from './collection-art';
import { collectionFor } from '../../../core/template-engine';
// Original vector geometry for the two website covers. All coordinates use a 720 × 480 artboard.
type Pen = CanvasRenderingContext2D;
function shape(c:Pen, d:string, fill:string, stroke='', width=1) {
  const path=new Path2D(d);
  if (fill) { c.fillStyle=fill; c.fill(path); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path); }
}
function oval(c:Pen,x:number,y:number,r:number,color:string,height=r) {
  c.fillStyle=color;
  c.beginPath();
  c.ellipse(x,y,r,height,0,0,2*Math.PI);
  c.fill();
}
function sky(c:Pen,colors:string[]) {
  const wash=c.createLinearGradient(0,0,0,480);
  colors.forEach((color,i)=>wash.addColorStop(i/(colors.length-1),color));
  c.fillStyle=wash;
  c.fillRect(0,0,720,480);
}
function bloom(c:Pen,x:number,y:number,r:number,amber:boolean) {
  c.save();
  c.translate(x,y);
  c.rotate(x*.3);
  for(let layer=0;layer<3;layer++){
    const shades=amber?['#bf4b10','#ed8014','#ffbe2a']:['#92371e','#d64b12','#ff9623'];
    for(let i=0;i<12;i++){
      c.rotate(Math.PI/6);
      oval(c,0,r*.61,r*.29,shades[layer],r*.45);
    }
    c.scale(.69,.69);
    c.rotate(.22);
  }
  oval(c,0,0,r*.6,'#ffdf70');
  c.restore();
}
function pavilion(c:Pen,x:number,y:number,scale:number,night=false) {
  const line=night?'#e0b584':'#9e5029';
  const stone=night?'#1a3847':'#e49758';
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  shape(c,'M-88 0V-104H88V0Z',stone,line,3);
  for(let i=-1;i<=1;i++){
    c.save();
    c.translate(i*54,0);
    shape(c,'M-21 0V-50Q-25-71-10-73Q-7-84 0-90Q7-84 10-73Q25-71 21-50V0Z',
      night?'#ffdc8e':'#873b26','#ffe0a4',4);
    shape(c,'M0-78V-50M-5-49H5L8-39L0-32L-8-39Z','#f6c356',line,1.8);
    c.restore();
  }
  shape(c,'M-102-103L-89-120H89L102-103Z M-72-120C-94-174-16-173 0-211C16-173 94-174 72-120Z',stone,line,3);
  for(let i=-2;i<=2;i++){
    shape(c,'M0-207Q'+i*32+'-167 '+i*25+'-120','','#ffd99d',2);
  }
  shape(c,'M0-232V-206 M-92-114H92 M-93-96H93 M-94-8H94','',line,3);
  oval(c,0,-213,6,'#fed278');
  c.restore();
}
function veranda(c:Pen) {
  sky(c,['#f7d998','#fff2c7','#f7c58a','#fff3d8']);
  for(let i=0;i<48;i++){
    c.save();
    c.translate(360,273);
    c.rotate(i*Math.PI/24);
    shape(c,'M0 0L-6-260H6Z','#fffbdf55');
    c.restore();
  }
  oval(c,360,273,120,'#ffcd69');
  oval(c,360,273,111,'#fff2bd');
  shape(c,'M0 315Q130 207 292 316Q468 236 720 300V400H0Z','#d6b076');
  for(let i=0;i<35;i++)oval(c,i*23,349,18+i*13%29,i%2?'#77824d':'#59683d',40+i*37%45);
  pavilion(c,203,402,.68);
  pavilion(c,517,402,.68);
  pavilion(c,360,402,1.04);
  for(let i=0;i<4;i++){
    c.fillStyle=i%2?'#d88146':'#a7522f';
    c.fillRect(94-i*8,401+i*7,532+i*16,7);
  }
  for(const side of [1,-1]){
    c.save();
    if(side<0){c.translate(720,0);c.scale(-1,1);}
    shape(c,'M0 0H361V52Q327 83 290 75Q256 120 210 110Q185 157 140 147Q151 206 96 218V480H0Z','#993d24');
    shape(c,'M361 39Q327 70 285 62Q248 107 202 97Q180 144 127 133Q140 192 84 207V480','','#ffd690',6);
    for(let i=0;i<6;i++){
      c.fillStyle=['#db8546','#f4b969','#f8cd86','#bf612c','#ffdb9d','#b96236'][i];
      c.fillRect(28+10*i,217,10,209);
    }
    shape(c,'M14 209H105V227H14Z M18 403H98V428H18Z','#f8bc6d','#773424',3);
    for(let j=0;j<3;j++){
      const x=123+j*53,y=252-j*51;
      shape(c,'M'+x+' 0V'+y,'','#9e5029',2);
      shape(c,'M'+(x-18)+' '+y+'q18 32 36 0Z','#cf7827','#945020',2);
      oval(c,x,y-9,5,'#fff8bb',11);
    }
    for(let i=0;i<22;i++){
      c.save();c.translate(83,460);c.rotate(-1.1+i*.113);
      shape(c,'M0 0Q-30-50 0-'+(85+i*67%102)+'Q30-54 0 0',i%2?'#394f32':'#607042');
      c.restore();
    }
    for(let i=0;i<20;i++)bloom(c,i*83%202,433+i*17%40,18+i%10,i%3===0);
    c.restore();
  }
  for(let i=0;i<=72;i++){
    const y=14+53*Math.sin(Math.PI*(i%24)/24);
    bloom(c,10*i,y,13,i%5!==1);
    if(i%12===0)for(let n=0;n<5;n++)bloom(c,i*10,y+15+n*15,10,n%2===1);
  }
}
function lake(c:Pen,green:boolean) {
  sky(c,green?['#062c36','#176368','#82b69e','#17474e','#062c36']:['#101c42','#254579','#cd99a1','#295380','#101c42']);
  for(let i=0;i<128;i++){
    const x=i*83%719,y=(i*i*71+13)%231;
    oval(c,x,y,1+i%3*.4,'#fff7cb');
    if(i%11===0)shape(c,'M'+x+' '+(y-10)+'l2 8 6 2-6 2-2 8-2-8-6-2 6-2Z','#ffdb94');
  }
  const halo=c.createRadialGradient(440,115,34,440,115,147);
  halo.addColorStop(0,'#fff2c06b');halo.addColorStop(1,'#fff2c000');
  c.fillStyle=halo;c.fillRect(280,0,330,280);
  shape(c,'M478 62A67 67 0 1 0 505 145A60 60 0 0 1 478 62','#fff1bc');
  const ridge=green?'#0c4448':'#182955';
  shape(c,'M0 145Q98 154 152 217Q254 167 383 246Q532 142 720 198V285H0Z',ridge+'85');
  shape(c,'M0 192Q136 146 275 259Q519 270 720 167V293H0Z',ridge);
  pavilion(c,107,292,.44,true);
  pavilion(c,174,292,.24,true);
  for(let i=0;i<52;i++)oval(c,i*41%720,285-(i*31%15),2.6,'#ffdb94');
  for(let i=0;i<215;i++){
    const y=294+i*29%185;
    const x=(i*89)%720;
    oval(c,x,y,3+i*13%28,Math.abs(x-440)<(y-290)*.42?'#ffdd99a6':'#c2edf444',1.4);
  }
  for(let i=0;i<13;i++){
    const x=i*179%720, y=336+i*61%138;
    if(x>190&&x<530)continue;
    oval(c,x,y,16,'#102537',5);
    shape(c,'M'+x+' '+y+'q-10-4 0-17q10 13 0 17','#ffdc82');
    oval(c,x,y+10,6,'#ffbf6670',2);
  }
}
export function paintVenue(c:Pen,premium:boolean,green=false,design='') {
  c.save();
  c.beginPath();c.rect(0,0,720,480);c.clip();
  if(collectionFor(design)) paintCollection(c,design,green);
  else if(premium) lake(c,green); else veranda(c);
  c.restore();
}
