// Original illustrations in a 540 x 960 coordinate system. The paper, poster and film
// use the same drawings. Timed movement is deterministic when the playhead is scrubbed.
export type Landscape = 'swans' | 'coast' | 'jali';
type Context = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const tau = 2 * Math.PI;

function brush(c: Context) {
  function path(d: string, fill?: Paint, stroke?: Paint, width = 1) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
  }
  function dot(x: number, y: number, r: number, fill: Paint, ry = r) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, tau);
    c.fill();
  }
  function wash(y: number, end: number, ...colors: string[]) {
    const paint = c.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }
  function place(x: number, y: number, size: number, angle: number, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.rotate(angle);
    draw();
    c.restore();
  }
  return {path, dot, wash, place};
}

function landscape(c: Context, kind: Landscape) {
  const {path, dot, wash, place} = brush(c);
  const coast = kind === 'coast', night = kind === 'jali';
  const sky = night ? ['#051a31','#073c50','#10565f','#66a899']
    : coast ? ['#79c9da','#e0f1ea','#fff6dc','#ffc58b']
    : ['#290d26','#5e102d','#871b3c','#ef8d66'];
  const sea = night ? ['#5dafa2','#124957','#052438']
    : coast ? ['#6bcacc','#1b8da2','#114866'] : ['#ffc18c','#a73049','#390e2a'];
  c.fillStyle = wash(0, 707, ...sky);
  c.fillRect(0,0,540,710);
  c.fillStyle = wash(705,965,...sea);
  c.fillRect(0,705,540,255);
  if (!night) {
    const sun = coast ? 365 : 270;
    const glow = c.createRadialGradient(sun,654,18,sun,654,172);
    glow.addColorStop(0,'#ffe794a1');
    glow.addColorStop(1,'#ffb35d00');
    dot(sun,654,172,glow);
    dot(sun,661,coast ? 32 : 55,'#fff1c3');
    for(let i=0;i<34;i++) dot((i*121)%575,590+i*3,12+i%7*8,'#fff2d62b',1+i%3);
  }
  path('M0 590 Q90 571 166 657 Q202 642 257 679 Q302 648 323 658 Q439 609 540 584 V708 H0Z',
    coast?'#729db0':night?'#347981':'#c25454');
  path('M0 621 Q83 603 159 674 L240 701 Q350 675 383 679 Q471 625 540 629 V708 H0Z',
    coast?'#456d87':night?'#1a5663':'#8e2d44');
  if (coast) {
    // Terraced houses and cypresses at the edge of the bay.
    c.save();
    c.beginPath();
    c.rect(0,0,540,705);
    c.clip();
    for(let row=0;row<4;row++) {
      for(let i=0;i<8-row;i++) {
        const x = i*31 + row*5;
        const y = 537 + i*14 + row*41 + Math.sin(i*7+row)*12;
        place(x,y,1,0,()=>{
          path('M0 0H36V58H0Z',['#fde8bb','#ffc383','#f48c6b','#f4ddc6'][(i*3+row)%4]);
          path('M0 0H11V58H0Z','#81483952');
          path('M-4 0L8 -10H27L39 0Z','#b45140');
          for(let k=0;k<4;k++) {
            c.fillStyle='#305565';
            c.fillRect(14+k%2*10,8+Math.floor(k/2)*16,5,9);
          }
        });
      }
    }
    for(let i=0;i<13;i++) {
      const x=(i*83)%193;
      dot(x,571+x*.7+(i%3)*40,5+i%3,'#205052',18+i%5*4);
    }
    c.restore();
    path('M0 668L91 691L191 697L223 719H0Z M540 645Q493 655 441 709H540Z','#254956');
    path('M0 719H231L195 725H0Z','#fbcc87');
  } else {
    const stone = night ? '#072d3d' : '#571632';
    const trim = night ? '#dcbd72' : '#f7b67e';
    function dome(x:number,y:number,s:number) {
      place(x,y,s,0,()=>{
        path('M-38 0V-40H38V0 M-35-40C-59-73-6-86 0-102C6-86 59-73 35-40Z',stone,trim,1.2);
        path('M0-121V-99 M-43-40H43 M-36-34H36 M-39-6H39',undefined,trim,1.7);
        dot(0,-111,3.5,trim);
        for(let j=-2;j<=2;j++) place(13*j,-13,1,0,()=>path('M-3 0V-9Q0-19 3-9V0Z','#ffe2a2'));
      });
    }
    for(let i=0;i<54;i++){
      const h = (i*47%19) + 5;
      c.fillStyle=stone;
      c.fillRect(i*10,707-h,11,h+3);
      dot(i*10+5,705-h*.55,1.3,trim);
    }
    if(night) {
      dome(270,706,.98);
      for(const x of [121,419]) {
        c.fillStyle=stone;
        c.fillRect(x-8,586,16,119);
        dome(x,590,.27);
        for(let j=0;j<3;j++) {
          c.fillStyle=trim;
          c.fillRect(x-13,590+31*j,26,2);
        }
      }
      for(const x of [51,182,358,489]) dome(x,703,.65);
    } else {
      for(const x of [55,485]) dome(x,702,.89);
      for(const x of [118,165,375,422]) dome(x,705,.44);
    }
  }
  for(let i=0;i<340;i++) {
    const y=728+(i*73.4)%230;
    const x=(i*107.6)%540;
    dot(x,y,3+i%16,i%2?'#fff8dd33':'#061c3024',.35+(i%6)*.13);
  }
}

// Two branches frame the lake or harbour. Each petal and leaf has its own vein.
function botanical(c: Context, coast: boolean) {
  const {path,dot,place,wash} = brush(c);
  const line = coast ? '#235342' : '#f6c285';
  const leaf = coast ? '#266558' : '#a52f4c';
  function bloom() {
    if(coast) {
      path('M0 -25 Q21 -28 19 6 Q18 19 6 24 Q1 32 -4 25 Q-25 20 -18 -7 Q-14 -24 -4 -23Z',
        wash(-24,26,'#ffea74','#f8bc1d','#df8113'),'#bf691c',1);
      path('M-13 4Q-14-15 0-19',undefined,'#fff59a',2.4);
      for(let i=0;i<15;i++) dot(2+i%5*2,((i*7)%22)-7,.74,'#d48723');
    } else {
      for(let j=0;j<10;j++) place(0,0,1,j*tau/10,()=>{
        path('M0 0 Q-17 -32 0 -34 Q17 -32 0 0',wash(-34,0,'#ffb49e','#da485e','#871331'),line,.95);
        path('M0 -4L0 -26',undefined,'#ffb887',.74);
      });
      dot(0,0,9,'#6b1431');
      for(let i=0;i<12;i++) dot(Math.cos(i*tau/12)*7,Math.sin(i*tau/12)*7,1.5,line);
      dot(0,0,4,'#fcc48f');
    }
  }
  for(const side of [1,-1]){
    c.save();
    if(side<0) {c.translate(540,0);c.scale(-1,1);}
    path('M-10 374 Q40 304 31 163 Q20 10 238 35 M34 149 Q74 76 129 146 M43 99 Q58 29 1 10 M32 227 Q49 213 69 206',undefined,line,2.3);
    for(const [x,y,angle,s] of [[32,260,.6,.85],[30,242,-.58,.91],[36,222,.9,.66],[32,190,-.62,1.1],[34,166,.67,1],[46,133,1.8,.84],[68,116,.27,.91],[95,119,1.2,.85],[108,126,2.39,.62],[45,91,-.92,1.1],[80,62,.22,.9],[96,53,2.37,.95],[145,39,2.15,1],[154,39,.56,.84],[196,35,1.89,.69],[36,305,.53,.65]]) {
      place(x,y,s,angle,()=>{
        path('M0 0 Q-27 -20 0 -55 Q22 -20 0 0Z',leaf,line,1);
        path('M0 0 Q-6 -27 0 -55 Q22 -20 0 0Z',coast?'#448857':'#de7d65',line,.6);
        for(let j=0;j<4;j++) path('M-2 '+(-7-j*7)+'l-8 -10',undefined,line,.7);
      });
    }
    for(const [x,y,s,a] of [[43,83,1.06,.38],[131,156,.79,-.57],[69,211,.56,.63],[205,41,.52,1]]) place(x,y,s,a,bloom);
    for(let j=0;j<3;j++) place(2,935-j*47,1.4-j*.26,1.7-j*.61,()=>{
      path('M0 0Q-28-40 0-91Q22-37 0 0Z',leaf,line);
      path('M0 0Q-8-50 0-91',undefined,line);
    });
    place(71,926,1.05,-.31,bloom);
    place(11,862,.72,.32,bloom);
    c.restore();
  }
}

// Eight interlocking tiles replace the pointed arch. Build each star from
// two squares, then illuminate its eight spokes one by one.
function star(c:Context, lit:number) {
  const {dot,path,place}=brush(c);
  path('M0-52L15-36H36V-15L52 0L36 15V36H15L0 52L-15 36H-36V15L-52 0L-36-15V-36H-15Z',
    '#113750','#eeb76d',1.4);
  for(let i=0;i<8;i++) place(0,0,1,tau*i/8,()=>{
    path('M0-46L10-22L0-7L-10-22Z',i<lit?'#ffe1a0':'#21817f','#f1c17e',1.2);
    path('M0-37L5-23L0-15L-5-23Z',i<lit?'#cd753b':'#082637');
    dot(12,-32,2,'#ffdfad');
  });
  dot(0,0,8,'#ffc677');
  dot(0,0,4,'#fbf0d8');
}

function lattice(c:Context) {
  const {path,place,dot}=brush(c);
  for(const side of [1,-1]){
    c.save();
    if(side<0){c.translate(540,0);c.scale(-1,1);}
    path('M0 0H265L0 264Z M0 960H243L0 717Z','#09293e','#e5c18b',3);
    for(let i=0;i<6;i++){
      for(let j=0;j<6-i;j++){
        place(13+i*42,12+j*42,.395,0,()=>star(c,(i+j)%3===0?8:0));
        if(i+j<5) place(13+i*42,953-j*42,.395,0,()=>star(c,(i+j)%3===0?8:0));
      }
    }
    path('M0 284L284 0M0 693L267 960',undefined,'#e3c796',1.6);
    for(let i=0;i<20;i++) dot(16,288+i*21,2.2,'#ffd889');
    c.restore();
  }
}

function constellation(c:Context,t:number){
  const {path,dot,place}=brush(c);
  const progress=smooth(t/2.65);
  const turn=(1-progress)*Math.PI/2+.09*Math.cos(t);
  place(270,156,1,turn,()=>{
    for(let i=0;i<8;i++) {
      const angle=tau*i/8;
      const r=100-21*smooth((t-i*.17)/1.32);
      place(r*Math.cos(angle),r*Math.sin(angle),.26,angle,()=>star(c,t>i*.27?8:0));
      if(t>i*.27) place(0,0,1,angle,()=>{
        path('M44 0H66',undefined,'#ffeab5',1.3);
        dot(55,0,2.8,'#fff2b8');
      });
    }
    place(0,0,.9,0,()=>star(c,Math.ceil(progress*8)));
  });
}

function smooth(value:number) {
  const x=Math.max(0,Math.min(1,value));
  return x*x*(3-2*x);
}

// Independent paper folds open from the bud outwards. Each bloom spreads
// its own reflection and ring, timed to the score.
function waterLily(c:Context,t:number) {
  const {path,dot,place,wash}=brush(c);
  const open=smooth(t/2.7);
  for(let i=0;i<3;i++){
    const phase=(Math.max(0,t)*.38+i/3)%1;
    c.strokeStyle='rgba(255,221,172,'+(.9*(1-phase))+')';
    c.lineWidth=1.9;
    c.beginPath();
    c.ellipse(0,5,52+phase*78,6+phase*16,0,0,tau);
    c.stroke();
  }
  dot(0,5,72,'#67143899',7);
  for(let i=-4;i<=4;i++) dot(i*10,15+Math.cos(i+t)*3,10,'#ffce8380',1.5);
  for(const row of [0,1,2]){
    const spread= .17 + (1.33-row*.3)*smooth((t-row*.38)/2.35);
    for(const i of [-3,3,-2,2,-1,1,0]){
      place(0,0,1-row*.18,spread*i/3,()=>{
        const petal=wash(-82,0,row===0?'#ffbd96':'#fff4cb',row===1?'#ea5672':'#f78b86','#a71c47');
        path('M0 1 Q-41-27 0-82 Q41-27 0 1Z',petal,'#ffe1a6',1.7);
        path('M0-3Q-8-41 0-77 M0-4Q9-39 0-77',undefined,'#fbd598',1.05);
      });
    }
  }
  for(let j=0;j<15;j++) {
    const phase=(Math.max(0,t)*.35+.47*j)%1;
    dot(Math.sin(j*22+t)*55*phase,-39-phase*103,open*(1-phase)*3,'#ffeaa4');
  }
}

function sailboat(c: Context) {
  const {path}=brush(c);
  path('M-60 0H65L46 13H-43Z','#a04d35','#532e2b',2);
  path('M-53 5H53 M0 0V-121',undefined,'#744734',2);
  path('M-4-111Q-55-45-51-7H-4Z','#fffae2','#c18958',1.3);
  path('M6-91L57-7H6Q24-42 6-91Z','#fff2cd','#c18958');
  path('M0-120L-32-114L0-107Z M-5-54H-37L-43-41H-5Z','#de6544');
  path('M-28 17L39 14L48 17L-39 20 M-14 25L22 21H40L-18 28Z','#fff9cb99');
}

export function illustratedScene(kind: Landscape) {
  const coast = kind==='coast', night = kind==='jali';
  function layer(draw:(c:Context)=>void) {
    const surface=document.createElement('canvas');
    surface.width=1080;
    surface.height=1920;
    const c=surface.getContext('2d')!;
    c.scale(2,2);
    draw(c);
    return surface;
  }
  const backdrop=layer(c=>landscape(c,kind));
  const border=layer(c=>{
    c.strokeStyle=coast?'#fff8d4':'#f7c68e';
    c.lineWidth=1.6;
    c.strokeRect(15,15,510,930);
    c.lineWidth=.65;
    c.strokeRect(20,20,500,920);
    if(night) lattice(c);
    else botanical(c,coast);
    // Fixed, seeded paper grain avoids flicker while encoding.
    let seed=723;
    const next=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<82000;i++){
      c.fillStyle=i%2?'#280f2712':'#fff2cf24';
      c.fillRect(next()*540,next()*960,.5+next(),.5);
    }
  });

  return (c:Context,t:number)=>{
    const {dot,path,place}=brush(c);
    const drift = Math.sin(t*.4);
    const settle = Math.min(1,t/7);
    c.drawImage(backdrop,0,0,540,960);
    for(let i=0;i<90;i++) {
      const y=711+i*2.6, wave=Math.sin(i*17+t*2.6);
      const x=(coast?365:270)+(12+i*.62)*Math.sin(172*i+.7*t);
      dot(x,y,(i%8+6)*(1+wave*.64),night?'#9decdc66':'#ffebba96',.5+i%3*.23);
    }
    if(night) {
      for(let i=0;i<106;i++) {
        const x=(i*113.32+t*1.4)%540, y=i*53.73%641;
        if(Math.abs(x-270)<165 && y>225 && y<574) continue;
        const pulse=.5+.5*Math.cos(2*t+i);
        place(x,y,.25+pulse*.65,0,()=>path('M0-6Q0 0 5 0Q0 0 0 6Q0 0-5 0Q0 0 0-6','#ffedbe'));
      }
      constellation(c,t);
      for(let i=0;i<29;i++) {
        const x=84+i*13.2,y=791+25*Math.cos(i*4+t*.6);
        dot(x,y,7,'#ffc47670',1.6);
        dot(x,y-4,2+Math.cos(i+t*5),'#fff5aa',3);
      }
    } else if(coast) {
      place(126+284*settle,785+5*Math.sin(t*2),.96,.047*Math.sin(t*2),()=>sailboat(c));
      for(let i=0;i<5;i++) place(518-i*22-t*14,611+Math.sin(i*71)*8+i*3,.6+i*.12,0,()=>{
        const h=8+6*Math.cos(i+t*4);
        path('M-12 '+(-h)+' Q-4 -6 0 0 Q4 -6 12 '+(-h),undefined,'#355e6d',2.2);
      });
    } else {
      for (const [x,y,size,delay] of [[133,778,.55,1.6],[405,778,.55,2.45],[270,839,1.12,.1]]) {
        place(x+4*Math.cos(t+delay),y+Math.sin(t*1.8+delay)*3,size,0,()=>waterLily(c,t-delay));
      }
      for(let i=0;i<18;i++) {
        const phase=i*7.1+t;
        const y=(i*211+t*60)%956;
        place((i%2?481:59)+29*Math.sin(phase),y,1,phase,()=>{
          dot(0,0,7,'#ffb68aa6',2+Math.cos(phase*2));
        });
      }
    }
    const zoom=night?0:3+drift*3;
    c.drawImage(border,-zoom,-zoom,540+zoom*2,960+zoom*2);
  };
}
