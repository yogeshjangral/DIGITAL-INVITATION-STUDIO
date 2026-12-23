// Original v1 illustrations for the hosted collection. Coordinates are in a 720 by 480 frame.
type Pen=CanvasRenderingContext2D;
const gold='#f7bf66', cream='#fff1c8', rose='#cb4b58', leaf='#245c50';

function draw(c:Pen,x:number,y:number,scale:number,angle:number,work:()=>void) {
  c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(angle);work();c.restore();
}
function path(c:Pen,d:string,color:string,line=0) {
  const p=new Path2D(d);
  if(line) { c.strokeStyle=color;c.lineWidth=line;c.stroke(p); }
  else { c.fillStyle=color;c.fill(p); }
}
function oval(c:Pen,x:number,y:number,w:number,h:number,color:string) {
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function box(c:Pen,x:number,y:number,w:number,h:number,color:string) {
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
function sky(c:Pen,top:string,bottom:string) {
  const ink=c.createLinearGradient(0,0,0,480);
  ink.addColorStop(0,top);ink.addColorStop(1,bottom);c.fillStyle=ink;c.fillRect(0,0,720,480);
}
function sparkles(c:Pen,n:number) {
  for(let j=1;j<=n;j++) draw(c,(j*137)%720,(j*j*17+31*j)%460,.3+(j%7)*.15,0,()=>{
    path(c,'M0 -7Q0 0 5 0Q0 0 0 7Q0 0 -5 0Q0 0 0 -7',cream);
  });
}
function spray(c:Pen) {
  path(c,'M0 0Q10 -90 110 -162',leaf,4);
  for(let j=0;j<6;j++) draw(c,3+j*j*2.4,-15-j*23,1-j*.05,j%2?1.3:-.65,()=>{
    path(c,'M0 0Q-31 -32 0 -72Q29 -41 0 0',j%2?'#508668':leaf);
    path(c,'M0 0V-57','#ffdc8380',1.5);
  });
}
function lamp(c:Pen) {
  const glow=c.createRadialGradient(0,-45,4,0,-45,88);
  glow.addColorStop(0,'#fff4a5cc');glow.addColorStop(1,'#ff8e2800');
  c.fillStyle=glow;c.fillRect(-90,-135,180,180);
  path(c,'M-70 0Q0 104 70 0Z','#ab3c2c');
  path(c,'M-65 4Q0 77 65 4M-50 2Q0 58 50 2',gold,3);
  oval(c,0,0,70,10,gold);oval(c,0,0,57,6,'#893135');
  path(c,'M0 0Q-28 -14 5 -76Q3 -49 13 -30Q23 -9 0 0',cream);
  path(c,'M0 0Q-9 -13 1 -31Q10 -11 0 0','#ff982e');
}
function clouds(c:Pen,y:number,color:string) {
  for(let i=0;i<10;i++)oval(c,i*83,y+15*Math.sin(i*2),88,48+i*13%34,color);
  box(c,0,y+15,720,100,color);
}
function rosebud(c:Pen) {
  for(let i=0;i<15;i++) draw(c,0,0,1-i*.052,i*2.4,()=>{
    oval(c,0,-22,30,24,['#b33954','#f17775','#ffad8e'][i%3]);
  });
  oval(c,0,0,6,6,gold);
}

export function paintCollection(c:Pen,id:string,green:boolean) {
  const dark=green?'#073938':'#151a40',mid=green?'#176160':'#343662';
  sky(c,dark,mid);sparkles(c,88);
  switch(id) {
    case 'amber-stepwell':
      oval(c,360,173,82,82,'#ffc375');
      for(let i=0;i<7;i++)draw(c,30+i*110,248,1,0,()=>{
        path(c,'M-57 0V-130H57V0H46V-51Q46 -92 0 -116Q-46 -92 -46 -51V0Z','#c36a46');
        path(c,'M-46 0V-51Q-46 -92 0 -116Q46 -92 46 -51V0',gold,3);
        box(c,-56,-139,112,9,gold);
        path(c,'M-54 -140Q-8 -157 0 -192Q8 -157 54 -140Z','#ef9960');
        oval(c,0,-191,4,5,gold);
      });
      box(c,0,246,720,234,mid);
      for(let j=0;j<50;j++)oval(c,360+Math.sin(j*7)*42,250+j*4.6,5+j%6*8,1.3,'#ffcb74aa');
      for(let j=0;j<10;j++)for(const side of [0,1]){
        const w=318-j*26,x=side?720-w:0;
        box(c,x,246+j*24,w,24,'#a84e37');box(c,x,246+j*24,w,8,'#ed9c58');
        box(c,x,246+j*24,w,2,cream);
        if(j%2===0)draw(c,side?x+20:w-20,244+j*24,.21,0,()=>lamp(c));
      }
      break;
    case 'kite-picnic':
      sky(c,'#73c4d4','#fff2c1');
      oval(c,527,99,65,65,'#ffe398');
      clouds(c,312,'#fff7db');
      oval(c,168,490,464,172,'#8dae65');oval(c,586,490,386,150,'#448265');
      for(let i=0;i<66;i++)oval(c,i*117%720,381+i*23%100,3,2,i%2?cream:gold);
      for(const [x,y,s,a] of [[194,126,.87,-.4],[398,153,1.12,.23],[590,199,.56,.48]]) {
        draw(c,x,y,s,a,()=>{
          path(c,'M0 94C78 141 -69 195 12 248',rose,3);
          for(let j=0;j<3;j++)draw(c,[22,2,-13][j],131+j*35,1,.3,()=>path(c,'M-12 -7L12 7V-7L-12 7Z',rose));
          path(c,'M0 -89L76 -12L0 94L-76 -12Z',rose);
          path(c,'M0 -89L-76 -12H0V94L76 -12H0Z',gold);
          path(c,'M0 -89V94M-76 -12Q0 -49 76 -12',cream,3);
          oval(c,0,-12,16,16,cream);
        });
      }
      path(c,'M250 401H415L475 460H195Z','#fff1d5');
      for(let j=0;j<8;j++)path(c,'M'+(255+j*22)+' 401L'+(205+j*37)+' 460','#df625b99',12);
      break;
    case 'citrus-arcade':
      sky(c,'#f4bd74','#fff2cd');
      for(let i=0;i<5;i++)draw(c,360,435,1-i*.07,0,()=>{
        path(c,'M-214 45V-165A214 214 0 0 1 214 -165V65',i===4?'#fff4ce':'#d97949',i===4?0:4);
      });
      for(const x of [311,409]) {
        c.beginPath();c.arc(x,244,80,0,2*Math.PI);
        c.strokeStyle='#a95c26';c.lineWidth=12;c.stroke();
        c.strokeStyle=gold;c.lineWidth=5;c.stroke();
      }
      path(c,'M285 136L298 117H324L337 136L311 164Z',leaf);
      path(c,'M285 136H337M298 117L311 164L324 117',cream,2);
      for(let j=0;j<9;j++)draw(c,360,245,1,(j-4)*.25,()=>{
        oval(c,0,147,3,7,'#bd672e');
      });
      for(const side of [-1,1])for(let j=0;j<4;j++)draw(c,360+side*(247+Math.sin(j)*35),450-j*104,1.1,side*.65,()=>{
        spray(c);oval(c,-12,-37,32,32,'#e8701b');oval(c,-21,-49,10,5,'#ffb543');
      });
      break;
    case 'jazz-atrium':
      for(let i=-13;i<=13;i++) draw(c,360,332,1,i*.108,()=>{
        path(c,'M0 0L-11 -289L0 -316L11 -289Z',i%2?'#be7951':gold);
        path(c,'M0 0V-286',dark,2);
      });
      for(let j=0;j<6;j++)for(let i=-8;i<8;i++){
        const a=44+j*11,b=a+11;
        path(c,`M${360+i*a} ${330+j*25}h${a}L${360+(i+1)*b} ${355+j*25}h-${b}Z`,(i+j)%2?mid:'#9a664e');
      }
      oval(c,358,407,206,23,'#100c2299');
      path(c,'M183 288L427 166Q470 149 534 161L451 212L450 292H560V339H510L505 406H491L485 339H266L260 406H244L239 339H183Z',dark);
      box(c,186,294,373,3,gold);
      for(let i=0;i<27;i++){box(c,201+i*13,307,12,22,cream);if(i%7!==2&&i%7!==6)box(c,210+i*13,307,7,13,dark);}
      break;
    case 'orbit-of-roses':
      for(const a of [-.45,.45])draw(c,360,240,1,a,()=>{
        for(const r of [0,10,16])path(c,`M${231+r} 0a${231+r} ${123+r} 0 1 1 0 -1Z`,gold,r===10?5:1);
      });
      for(let i=0;i<12;i++) {
        const a=i*.52;
        draw(c,360+258*Math.cos(a),240+164*Math.sin(a),.74+.25*Math.cos(i*4),a,()=>{
          path(c,'M0 0Q38 -43 79 -10Q52 28 0 0',leaf);rosebud(c);
        });
      }
      break;
    case 'cloud-cradle':
      sky(c,'#7199bd','#f9d7cf');sparkles(c,105);
      clouds(c,389,'#f5d2cd');clouds(c,445,'#fff3df');
      for(const x of [222,498])path(c,'M'+x+' 0V239',cream,3);
      path(c,'M197 133C272 315 467 291 523 133C536 400 194 405 197 133',gold);
      path(c,'M204 168C271 368 450 368 516 168',cream,4);
      for(let j=0;j<7;j++)oval(c,250+j*36,227+Math.sin(j*.524)*70,6,6,cream);
      draw(c,360,170,1,0,()=>path(c,'M0 -60L15 -19L59 -19L23 8L37 50L0 25L-37 50L-23 8L-59 -19L-15 -19Z',cream));
      break;
    case 'evening-lamps':
      sky(c,'#641f47','#d96339');
      for(let i=0;i<24;i++)draw(c,360,249,1,i*Math.PI/12,()=>{
        path(c,'M0 0Q-67 -136 0 -224Q67 -136 0 0',gold,2);
        oval(c,0,-203,4,8,cream);
      });
      oval(c,360,324,321,52,'#792039');
      oval(c,360,310,321,52,'#ea8740');
      for(const x of [141,360,579])draw(c,x,282,x===360?1.7:1,0,()=>lamp(c));
      for(let j=0;j<39;j++)oval(c,54+j*16,408+Math.sin(j*.5)*10,6,3,gold);
      break;
    case 'summit-lines':
      sky(c,green?'#073938':'#132649',green?'#35b9a2':'#5689bd');
      oval(c,490,176,117,117,'#fbd993');
      for(let i=0;i<17;i++){
        const h=100+(i*71)%213;
        box(c,i*46,410-h,43,h,mid);
        for(let j=0;j<h-15;j+=15)box(c,i*46+5,420-h+j,33,3,(i+j)%4?'#ffffff52':gold);
      }
      path(c,'M0 395L444 130L720 355V480H0Z',dark);
      for(let i=0;i<25;i++)path(c,`M${20+i*28} 437L444 130`,'#72d2d2',2);
      path(c,'M0 397L444 130L720 355M0 427L444 187L720 385',cream,5);
      box(c,0,437,720,43,dark);
      break;
    case 'harvest-table':
      sky(c,'#abc292','#f6d599');
      for(let i=0;i<6;i++)draw(c,i*135,0,1.35,Math.PI+.44,()=>spray(c));
      path(c,'M165 203H555L772 480H-52Z','#fff0cc');
      path(c,'M331 203H389L448 480H272Z',leaf);
      for(const side of [-1,1])for(let i=0;i<3;i++) {
        const x=360+side*(118+43*i),y=248+i*86;
        oval(c,x,y,41+13*i,22+i*6,'#c69151');oval(c,x,y,38+13*i,19+i*6,cream);
        oval(c,x,y,19,14,'#d6a12d');oval(c,x+5,y-11,11,9,'#d6a12d');
        path(c,`M${x+5} ${y-14}q5 -18 22 -10q-7 15 -22 10`,leaf);
      }
      for(let i=0;i<3;i++)draw(c,360,252+i*97,.68+i*.06,0,()=>{
        oval(c,0,0,22,9,'#bd7536');box(c,-7,-70,14,70,cream);
        path(c,'M0 -71Q-13 -82 1 -104Q15 -79 0 -71','#ff822e');
      });
      break;
  }
}
