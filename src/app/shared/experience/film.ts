import { restoreCard } from '../../core/invitations';
import type { Invitation } from '../../core/invitations';
import { seal } from './ornament';
import { renderCard } from './files';
import { makeTheatre } from './theatre';
import { illustratedScene } from './landscapes';

type Context = CanvasRenderingContext2D;
const gold = '#ffda9e';
const ivory = '#fff7ed';
const wine = '#4b0b20';
const script = (size: number) => size + 'px "Great Vibes", cursive';
const serif = (size: number) => 'italic 500 ' + size + 'px "Cormorant Garamond", serif';
const book = (size: number) => '500 ' + size + 'px "Playfair Display", serif';

function ease(n: number) {
  const x = Math.max(0, Math.min(1, n));
  return x*x*(3-2*x);
}

function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element;
}

function lettering(ctx: Context, text: string, font: string, y: number, color = ivory,
                   progress = 1, write = false, width = 436) {
  if (!progress || !text) return;
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.globalAlpha *= Math.min(1, progress * (write ? 4 : 1));
  if (write) {
    const span = Math.min(width, ctx.measureText(text).width) + 54;
    ctx.beginPath();
    ctx.rect(270-span/2, 0, span*progress, 960);
    ctx.clip();
  }
  ctx.fillText(text, 270, y + (1-progress)*(write ? 4 : 15), width);
  ctx.restore();
}

function illustratedTitles(ctx: Context, card: Invitation, date: Date, t: number) {
  const coast = card.scene==='coast', night = card.scene==='jali';
  const ink = coast ? '#153f52' : '#fff7e3';
  const accent = coast ? '#854227' : '#ffda99';
  const names=card.names.trim().split(/\s*(?:&|\band\b)\s*/i).filter(Boolean);
  const pair=names.length===2;
  const intro=1-ease((t-(night?2:1.1))/.65);
  const fade=(start:number)=>ease((t-start-(night ? .95 : 0))/.87);
  const baseline=night?281:238;
  ctx.save();
  if (!coast) {
    ctx.shadowColor = night ? '#082535' : '#531326';
    ctx.shadowOffsetY = 1;
    ctx.shadowBlur = 4;
  }
  const display=night ? book(63) : coast ? serif(92) : script(89);
  if(!night) {
    ctx.save();
    ctx.strokeStyle=accent;
    ctx.lineWidth=1.5;
    ctx.stroke(new Path2D('M218 176Q255 176 270 157Q285 176 322 176 M236 176Q261 176 270 188Q279 176 304 176'));
    ctx.fillStyle=accent;
    ctx.fill(new Path2D('M270 166L275 174L270 182L265 174Z'));
    ctx.restore();
  }
  lettering(ctx,card.occasion.toUpperCase().split('').join(' '),book(18),baseline,accent,1,false,302);
  if(intro>0) {
    lettering(ctx,pair ? names.map(n=>Array.from(n)[0]).join('  &  ') : card.names,display,402,ink,intro,false,350);
    lettering(ctx,night ? 'Bismillahir Rahmanir Raheem' : 'An invitation for you',serif(31),482,ink,intro,false,365);
  }
  if(pair) {
    lettering(ctx,names[0],display,night?348:329,ink,fade(1.6),!night,364);
    lettering(ctx,'&',serif(40),389,accent,fade(2.25));
    lettering(ctx,names[1],display,night?460:477,ink,fade(2.62),!night,367);
  } else lettering(ctx,card.names,display,419,ink,fade(1.65),true,390);
  lettering(ctx,date.toLocaleDateString('en-GB',{dateStyle:'long'}),book(28),533,ink,fade(3.65),false,340);
  lettering(ctx,card.venue,serif(28),572,ink,fade(4.2),false,315);
  ctx.restore();
}

function titles(ctx: Context, card: Invitation, date: Date, t: number) {
  const moon=card.scene==='dance';
  const fade=(start:number)=>ease((t-start)/.85);
  ctx.save();
  const shade=ctx.createLinearGradient(0,0,0,522);
  shade.addColorStop(0,moon?'#0c134277':'#50162fcc');
  shade.addColorStop(.67,moon?'#0b143990':'#541432a0');
  shade.addColorStop(1,'#18051600');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,540,522);
  ctx.shadowColor='#2e1026';
  ctx.shadowBlur=6;
  const when=date.toLocaleDateString('en-GB',{dateStyle:'long'});
  if (moon) {
    lettering(ctx,card.occasion.toUpperCase(),book(21),102,gold,1,false,380);
    const names=card.names.split(/\s*(?:&|\band\b)\s*/i);
    if(names.length===2) {
      lettering(ctx,names[0],book(63),188,ivory,fade(.2),true,394);
      lettering(ctx,'&',script(44),236,gold,fade(.95));
      lettering(ctx,names[1],book(63),301,ivory,fade(1.4),true,394);
    } else lettering(ctx,card.names,book(67),222,ivory,fade(.2),true,410);
    lettering(ctx,when,book(32),353,gold,fade(3.2));
    lettering(ctx,card.venue,serif(28),381,ivory,fade(4),false,400);
  } else {
    lettering(ctx,'An invitation for you',script(51),154,ivory,1-fade(1.6));
    lettering(ctx,card.occasion.toUpperCase(),book(23),125,gold,fade(2.3),false,390);
    lettering(ctx,card.names,script(92),237+35*(1-fade(1.55)),ivory,fade(1.55),true,410);
    lettering(ctx,when,book(35),317,ivory,fade(2.9));
    lettering(ctx,card.venue,serif(30),364,gold,fade(3.7),false,396);
  }
  ctx.restore();
}

// Each sheet is cached so the month, weekdays and type stay sharp during the turn.
function monthSheet(event: Date, offset: number) {
  const paper = canvas(840, 880);
  const ctx = paper.getContext('2d')!;
  ctx.scale(2,2);
  const month = new Date(event.getFullYear(),event.getMonth()+offset,1);
  const days = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const first = (month.getDay()+6)%7;
  const gradient = ctx.createLinearGradient(0,0,0,440);
  gradient.addColorStop(0,'#cba897');
  gradient.addColorStop(.09,'#fff8ef');
  gradient.addColorStop(1,'#f7ebe0');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,420,440);
  ctx.textAlign = 'center';
  ctx.fillStyle = wine;
  ctx.font = book(47);
  ctx.fillText(month.toLocaleString('en-GB',{month:'long'}),210,78);
  ctx.font = '500 17px Inter';
  ctx.fillText(String(month.getFullYear()).split('').join(' '),210,114);
  for (let i=0;i<7;i++) ctx.fillText('MTWTFSS'[i],48+i*54,161);
  ctx.font = book(23);
  let target = [0,0];
  for (let day=1;day<=days;day++) {
    const index = first+day-1;
    const x = 48+(index%7)*54, y = 205+Math.floor(index/7)*41;
    ctx.fillStyle = index%7>4 ? '#ac2d43' : wine;
    ctx.fillText(String(day),x,y);
    if(day===event.getDate()) target = [x,y-8];
  }
  return {paper,target};
}

const palettes = {
  wine: { sky:['#911635','#440919','#18030a'], envelope:['#49061c','#6c1027','#8b172e','#6e0e25','#9f203a'] },
  moon: { sky:['#203979','#14254b','#040b1a'], envelope:['#0b1238','#142759','#254377','#142557','#31578e'] },
  jali: { sky:['#126653','#053f34','#021813'], envelope:['#03231f','#074338','#116252','#075044','#18705e'] },
  coast: { sky:['#ffefd6','#afdad6','#527f95'], envelope:['#875c59','#c78a81','#efb4a8','#dfa197','#fac9be'] },
} as const;

function calendar(ctx: Context, sheets: ReturnType<typeof monthSheet>[], t: number, pastel:boolean) {
  ctx.save();
  ctx.globalAlpha = ease((t-9.25)/0.68);
  ctx.translate(0,(1-ctx.globalAlpha)*55);
  lettering(ctx,'Save the date',script(76),171,pastel?'#704437':ivory);
  seal(ctx,270,221,28,pastel?'#9a6954':gold);
  ctx.translate(60,314);
  ctx.shadowColor='#0d0009';
  ctx.shadowBlur=24;
  ctx.fillStyle='#b68754';
  ctx.fillRect(-3,-52,426,495);
  ctx.shadowBlur=0;
  ctx.fillStyle=pastel?'#52718b':'#350613';
  ctx.fillRect(-1,-50,422,52);
  const page = Math.min(3,Math.max(0,(t-9.9)/0.61));
  const index = Math.floor(page);
  const turn = ease(page-index);
  const sheet = sheets[index];
  ctx.drawImage(sheets[Math.min(3,index+1)].paper,0,0,420,440);
  if (index<3) {
    // Project a page rotating around the binding with perspective and a cast shadow.
    const angle = turn*Math.PI*0.5;
    const height = 440*Math.cos(angle);
    ctx.fillStyle='rgba(63,14,0,'+(Math.sin(turn*Math.PI)*0.45)+')';
    ctx.fillRect(0,0,420,height+45*Math.sin(turn*Math.PI));
    for (let i=0;i<55;i++) {
      const expand = Math.sin(angle)*i*0.95;
      ctx.drawImage(sheet.paper,0,i*16,840,16,-expand,i*height/55,420+2*expand,height/55+0.6);
    }
  } else {
    ctx.strokeStyle='#ac153a';
    ctx.lineWidth=2.8;
    ctx.beginPath();
    ctx.ellipse(sheet.target[0],sheet.target[1],24,19,-0.3,-1.3,-1.3+6.65*ease((t-11.78)/0.52));
    ctx.stroke();
  }
  for(let i=0;i<10;i++){
    ctx.fillStyle=gold;
    ctx.beginPath();
    ctx.roundRect(25+i*40,-66,9,33,5);
    ctx.fill();
  }
  ctx.restore();
}

function envelope(ctx: Context, card: HTMLCanvasElement, t: number, colors: readonly string[]) {
  const enter = ease((t-13.35)/0.72);
  const open = ease((t-13.96)/0.78);
  const rise = ease((t-14.44)/1.32);
  const settle = ease((t-15.4)/0.92);
  ctx.save();
  ctx.translate(0, (1-enter)*590);
  const fold = (color:string, ...points:number[]) => {
    ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle='#ecc381ac';
    ctx.stroke();
  };
  const y = 410+rise*480;
  const flap = y+Math.cos(open*Math.PI)*193;
  ctx.fillStyle=colors[0];
  ctx.fillRect(35,y,470,310);
  if(open>0.5) fold(colors[1],35,y,270,flap,505,y);
  const width = 184+rise*244+settle*43;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,0,540,y+309);
  ctx.clip();
  ctx.shadowColor='#14000a';
  ctx.shadowBlur=20;
  ctx.drawImage(card,270-width/2,430-rise*365+settle*25,width,width*1.5);
  ctx.restore();
  fold(colors[2],35,y,270,y+170,505,y,505,y+310,35,y+310);
  fold(colors[3],35,y+310,270,y+128,505,y+310);
  if(open<=0.5) {
    fold(colors[4],35,y,270,flap,505,y);
    ctx.fillStyle=gold;
    ctx.beginPath();
    ctx.arc(270,flap,28,0,Math.PI*2);
    ctx.fill();
    seal(ctx,270,flap,32,wine);
  }
  ctx.restore();
}

// A brass date dial for the waltz and a pleated paper rosette for the birthday.
function dateMedallion(ctx: Context, date: Date, t: number, moon: boolean) {
  const open=ease((t-9.22)/1.02);
  const tau=2*Math.PI;
  ctx.save();
  ctx.globalAlpha=open;
  lettering(ctx,moon?'Save the date':'Join us on',script(72),176);
  ctx.translate(270,477);
  if (moon) {
    ctx.strokeStyle=gold;
    for (const r of [186,213]) {
      ctx.beginPath();
      ctx.arc(0,0,r,-Math.PI/2,-Math.PI/2+tau*open);
      ctx.stroke();
    }
    ctx.rotate((1-open)*1.7);
    for (let i=0;i<60;i++) {
      ctx.rotate(tau/60);
      ctx.fillStyle=gold;
      if (i%5===0) seal(ctx,0,-199,16,gold);
      else ctx.fillRect(-.75,-204,1.5,9);
    }
    ctx.rotate(.5*t);
    for (let i=0;i<2;i++) {
      ctx.rotate(Math.PI);
      ctx.shadowColor=gold;
      ctx.shadowBlur=16;
      ctx.beginPath();
      ctx.arc(0,-213,5,0,tau);
      ctx.fill();
    }
  } else {
    for(let i=0;i<64;i++) {
      ctx.rotate(tau/64);
      const fold=ease((t-9.2-(i%16)*.045)/.62);
      ctx.beginPath();
      ctx.moveTo(0,0);
      const edge=(r:number)=>163+(r-163)*fold;
      ctx.lineTo(0,-edge(i%2?232:208));
      const r=edge(i%2?208:232);
      ctx.lineTo(r*Math.sin(tau/64),-r*Math.cos(tau/64));
      ctx.fillStyle=['#f3a997','#cd5b63','#ffd39a','#e78a6c'][i%4];
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0,0,164,0,tau);
    ctx.fillStyle=wine;
    ctx.fill();
    ctx.strokeStyle=gold;
    ctx.lineWidth=4;
    ctx.stroke();
  }
  ctx.restore();
  const reveal=(start:number)=>ease((t-start)/.56);
  lettering(ctx,date.toLocaleString('en-GB',{month:'long'}),serif(47),411,gold,reveal(9.74),false,246);
  lettering(ctx,String(date.getDate()),book(108),528,ivory,reveal(10.04));
  lettering(ctx,String(date.getFullYear()),book(32),589,gold,reveal(10.36));
  lettering(ctx,date.toLocaleString('en-GB',{weekday:'long'}),serif(46),800,ivory,reveal(10.72));
}

// One time-based renderer for playback, scrubbing and encoding. Controls stay outside the canvas.
export async function makeFilm(surface: HTMLCanvasElement, card: Invitation) {
  card = restoreCard(card);
  let date = new Date(card.date+'T'+card.time);
  if (!Number.isFinite(date.valueOf())) throw Error('Enter an event date and time.');
  await Promise.all([script(96),serif(31),book(35),'500 17px Inter'].map(font=>document.fonts.load(font)));
  let still = await renderCard(card);
  const makeSheets = () => card.scene==='dance' || card.scene==='cake'
    ? [] : [-3,-2,-1,0].map(offset=>monthSheet(date,offset));
  let sheets = makeSheets();
  const ctx = surface.getContext('2d',{alpha:false})!;
  ctx.scale(surface.width/540,surface.height/960);
  const scene = card.scene;
  const stage = scene==='dance' || scene==='cake' ? canvas(surface.width,surface.height) : undefined;
  const theatre = stage && (scene==='dance' || scene==='cake')
    ? makeTheatre(stage,scene,card.template)
    : undefined;
  const paint = scene==='dance' || scene==='cake' ? undefined : illustratedScene(scene);
  const velvet = ctx.createRadialGradient(100,510,20,266,433,588);
  const moon = scene==='dance';
  const palette = scene==='coast' || scene==='jali' ? palettes[scene] : moon ? palettes.moon : palettes.wine;
  velvet.addColorStop(0,palette.sky[0]);
  velvet.addColorStop(.55,palette.sky[1]);
  velvet.addColorStop(1,palette.sky[2]);
  return {
    // Reuse the WebGL stage while the host edits only the lettering and stationery.
    async update(next: Invitation) {
      next = restoreCard(next);
      const nextStill = await renderCard(next);
      if (card.date !== next.date) {
        date = new Date(next.date+'T'+next.time);
        sheets = makeSheets();
      }
      still = nextStill;
      card = next;
    },
    frame(t: number) {
      if (t<9.86) {
        if (paint) {
          paint(ctx,t);
          illustratedTitles(ctx,card,date,t);
        } else if (stage && theatre) {
          theatre.frame(t);
          ctx.drawImage(stage,0,0,540,960);
          titles(ctx,card,date,t);
        }
      }
      if (t>9) {
        ctx.save();
        ctx.globalAlpha = ease((t-9)/0.85);
        ctx.fillStyle=velvet;
        ctx.fillRect(0,0,540,960);
        for(let i=0;i<95;i++) {
          const x = i*231.73%540, y = (i*97.3+12*t)%960;
          ctx.fillStyle='rgba(255,202,150,'+(0.32+0.26*Math.sin(i*15+t*3))+')';
          ctx.beginPath();
          ctx.arc(x,y,0.6+i%4*0.4,0,Math.PI*2);
          ctx.fill();
        }
        ctx.restore();
        if (t<13.8) {
          ctx.save();
          ctx.translate(0,-802*ease((t-13)/0.8));
          if (theatre) dateMedallion(ctx,date,t,moon);
          else calendar(ctx,sheets,t,scene==='coast');
          ctx.restore();
        }
        if (t>13.35) envelope(ctx,still,t,palette.envelope);
      }
    },
    dispose: () => theatre?.dispose(),
  };
}
