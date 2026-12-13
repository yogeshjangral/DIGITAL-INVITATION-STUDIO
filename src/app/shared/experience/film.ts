import type { Invitation } from '../../core/invitations';
import { renderCard } from './files';
import { makeTheatre, loadPortraits } from './theatre';
import { rivieraBook } from './riviera';
import { lanternCourt } from './lanterns';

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

function rivieraTitles(ctx:Context, card:Invitation, date:Date, t:number) {
  const ink='#704437', blue='#455f76', rose='#a46552';
  const fade=(start:number, length=.65)=>ease((t-start)/length);
  const names=card.names.trim().split(/\s*(?:&|\band\b)\s*/i).filter(Boolean);
  lettering(ctx,'Together with our families',serif(28),194,blue,fade(3.46),false,303);
  if(names.length===2) {
    lettering(ctx,names[0],script(83),301,ink,fade(3.74,1.06),true,382);
    lettering(ctx,'&',serif(42),354,rose,fade(4.42));
    lettering(ctx,names[1],script(83),441,ink,fade(4.7,1.06),true,388);
  } else {
    lettering(ctx,card.names,script(73),373,ink,fade(3.74,1.35),true,413);
  }
  lettering(ctx,card.occasion.toUpperCase(),book(19),498,rose,fade(5.4),false,330);
  lettering(ctx,date.toLocaleDateString('en-GB',{dateStyle:'long'}),book(34),549,blue,fade(5.75),false,350);
  lettering(ctx,card.venue,serif(30),598,ink,fade(6.1),false,348);
}

function courtyardTitles(ctx: Context, card: Invitation, date: Date, t: number) {
  const fade = (start:number, length=.75)=>ease((t-start)/length);
  const names = card.names.trim().split(/\s*(?:&|\band\b)\s*/i).filter(Boolean);
  ctx.save();
  const shade=ctx.createLinearGradient(0,674,0,900);
  shade.addColorStop(0,'#002c2300');
  shade.addColorStop(.45,'#002c23ba');
  shade.addColorStop(1,'#002c23');
  ctx.fillStyle=shade;
  ctx.fillRect(0,674,540,286);
  for(let i=0;i<68;i++) {
    const x=i*187.1%540, y=(i*117.3+285-t*4)%285;
    ctx.fillStyle='rgba(255,235,184,'+(.4+.38*Math.sin(t*3+i))+')';
    ctx.beginPath();
    ctx.arc(x,y,.5+i%4*.35,0,2*Math.PI);
    ctx.fill();
  }
  ctx.shadowColor='#031429';
  ctx.shadowBlur=7;
  if(names.length===2) {
    lettering(ctx,names[0],book(56),119,gold,fade(2.5),false,342);
    lettering(ctx,'W E D S',book(17),162,ivory,fade(2.78));
    lettering(ctx,names[1],book(56),226,gold,fade(2.99),false,368);
  } else {
    lettering(ctx,card.names,book(54),176,gold,fade(2.5),false,420);
  }
  const blessing=1-fade(4.6);
  lettering(ctx,'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ','35px serif',769,gold,blessing);
  lettering(ctx,'Bismillahir Rahmanir Raheem',serif(29),821,ivory,blessing);
  lettering(ctx,card.occasion.toUpperCase(),book(20),741,gold,fade(5.2));
  lettering(ctx,date.toLocaleDateString('en-GB',{dateStyle:'long'}),book(34),792,ivory,fade(5.5));
  lettering(ctx,card.venue,serif(30),835,gold,fade(5.85),false,398);
  ctx.restore();
}

function titles(ctx: Context, card: Invitation, date: Date, t: number) {
  const names = card.names.trim().split(/\s*(?:&|\band\b)\s*/i).filter(Boolean);
  const pair = names.length === 2;
  const initials = names.map(n=>Array.from(n)[0]).join('   &   ');
  const fade = (start: number, length = 0.72) => ease((t-start)/length);
  ctx.save();
  const moon = card.template==='midnight-vows';
  const height = card.scene==='dance' ? 476+154*fade(4.1,1.3) : 630;
  const shade = ctx.createLinearGradient(0,0,0,height);
  shade.addColorStop(0,moon?'#030d290f':'#110008b0');
  shade.addColorStop(0.4,moon?'#0816379a':'#19010dbd');
  shade.addColorStop(0.81,'#18030d94');
  shade.addColorStop(1,'#19010900');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,540,630);
  ctx.shadowColor = '#170007';
  ctx.shadowBlur = 9;
  const intro = 1-fade(0.86,0.75);
  lettering(ctx,card.occasion.toUpperCase(),book(22),133,gold,intro);
  lettering(ctx,pair ? initials : card.names,script(82),258,ivory,intro);
  lettering(ctx,'You’re invited',script(74),741,ivory,intro);
  lettering(ctx,'✦',book(26),797,gold,intro);
  lettering(ctx,pair ? 'Together with our families' : 'Please join us',serif(31),85,ivory,fade(1.9));
  if (pair) {
    lettering(ctx,names[0],moon?book(73):script(94),185,ivory,fade(2.65,1.25),true,398);
    lettering(ctx,'&',script(50),247,gold,fade(3.6));
    lettering(ctx,names[1],moon?book(73):script(94),332,ivory,fade(3.95,1.3),true,398);
  } else {
    lettering(ctx,card.names,script(95),252,ivory,fade(2.65,1.5),true,405);
  }
  lettering(ctx,card.occasion.toUpperCase(),book(21),396,gold,fade(5));
  lettering(ctx,date.toLocaleDateString('en-GB',{dateStyle:'long'}),book(34),448,ivory,fade(5.45));
  lettering(ctx,card.venue,serif(31),493,ivory,fade(5.98),false,397);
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
  lanterns: { sky:['#126653','#053f34','#021813'], envelope:['#03231f','#074338','#116252','#075044','#18705e'] },
  riviera: { sky:['#ffefdf','#f6d6cd','#a8c2dc'], envelope:['#875c59','#c78a81','#efb4a8','#dfa197','#fac9be'] },
} as const;

function calendar(ctx: Context, sheets: ReturnType<typeof monthSheet>[], t: number, pastel:boolean) {
  ctx.save();
  ctx.globalAlpha = ease((t-9.25)/0.68);
  ctx.translate(0,(1-ctx.globalAlpha)*55);
  lettering(ctx,'Save the date',script(76),171,pastel?'#704437':ivory);
  lettering(ctx,'✦',book(24),232,pastel?'#9a6954':gold);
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
    lettering(ctx,'✦',book(26),flap+9,wine);
  }
  ctx.restore();
}

// Small pools of light move along the stage rim, with petals drifting in the updraft.
function atmosphere(ctx:Context, time:number, moon:boolean, birthday:boolean) {
  const appear=ease((time-3.2)/1.25);
  if(!appear) return;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const tint=moon?'160,194,255':'255,171,139';
  for(let i=0;i<10;i++) {
    const angle=tau*i/10+time*.33;
    const x=270+207*Math.cos(angle), y=800+79*Math.sin(angle);
    const r=69+24*Math.sin(angle*2-time*3);
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'rgba('+tint+',.55)');
    glow.addColorStop(.33,'rgba('+tint+',.28)');
    glow.addColorStop(1,'rgba('+tint+',0)');
    ctx.fillStyle=glow;
    ctx.globalAlpha=appear*(.48+.45*Math.sin(time*2+i)**2);
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<36;i++) {
    const fall=(time*(.13+(i%5)*.023)+.618*i)%1;
    const phase=i*33+time*2;
    const x=42+(i*193%456)+29*Math.sin(phase*.78)+12*Math.cos(phase);
    const y=920*fall;
    const margin=birthday?122:183-61*ease((time-4.03)/1.42);
    const clear=1-ease((margin-Math.abs(x-270))/36)*ease((birthday ? 119-Math.abs(y-590) : 147-Math.abs(y-570))/36);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(phase*.75);
    ctx.scale(1+.27*Math.cos(phase),.7*Math.sin(phase*1.36));
    ctx.globalAlpha=clear*appear*.86*Math.sin(Math.PI*fall);
    ctx.fillStyle=moon?'#b2d8ff':i%3===0?'#fce1a9':'#f79093';
    if(birthday) ctx.fillRect(-3,-6,6,12);
    else {
      ctx.beginPath();
      ctx.moveTo(-6,0);
      ctx.bezierCurveTo(-1,-8,8,-5,6,0);
      ctx.bezierCurveTo(4,4,0,6,-6,0);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

const tau=2*Math.PI;

// One time-based renderer for playback, scrubbing and encoding. Controls stay outside the canvas.
export async function makeFilm(surface: HTMLCanvasElement, card: Invitation) {
  let date = new Date(card.date+'T'+card.time);
  if (!Number.isFinite(date.valueOf())) throw Error('Enter an event date and time.');
  await Promise.all([script(96),serif(31),book(35),'500 17px Inter'].map(font=>document.fonts.load(font)));
  let still = await renderCard(card);
  let sheets = [-3,-2,-1,0].map(offset=>monthSheet(date,offset));
  const ctx = surface.getContext('2d',{alpha:false})!;
  ctx.scale(surface.width/540,surface.height/960);
  const stage = canvas(surface.width,surface.height);
  const portraits=card.scene==='dance' ? await loadPortraits() : undefined;
  const courtyard = card.scene==='lanterns';
  const pastel = card.scene==='riviera';
  const theatre: {frame(t:number):void; dispose():void; engrave?(names:string):void} =
    card.scene==='riviera' ? await rivieraBook(stage,card.names)
    : card.scene==='lanterns' ? await lanternCourt(stage)
    : makeTheatre(stage,card.scene,card.template,portraits);
  const velvet = ctx.createRadialGradient(100,510,20,266,433,588);
  const moon = card.template==='midnight-vows';
  const palette = pastel ? palettes.riviera : courtyard ? palettes.lanterns : moon ? palettes.moon : palettes.wine;
  velvet.addColorStop(0,palette.sky[0]);
  velvet.addColorStop(.55,palette.sky[1]);
  velvet.addColorStop(1,palette.sky[2]);
  return {
    // Reuse the WebGL stage while the host edits only the lettering and stationery.
    async update(next: Invitation) {
      const nextStill = await renderCard(next);
      if (card.date !== next.date) {
        date = new Date(next.date+'T'+next.time);
        sheets = [-3,-2,-1,0].map(offset=>monthSheet(date,offset));
      }
      theatre.engrave?.(next.names);
      still = nextStill;
      card = next;
    },
    frame(t: number) {
      if (t<9.86) {
        theatre.frame(t);
        ctx.drawImage(stage,0,0,540,960);
        if (pastel) rivieraTitles(ctx,card,date,t);
        else if (courtyard) courtyardTitles(ctx,card,date,t);
        else {
          atmosphere(ctx,t,moon,card.scene==='cake');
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
          calendar(ctx,sheets,t,pastel);
          ctx.restore();
        }
        if (t>13.35) envelope(ctx,still,t,palette.envelope);
      }
    },
    dispose: () => theatre.dispose(),
  };
}
