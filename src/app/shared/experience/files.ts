import { seal } from './ornament';
import { Invitation, restoreCard } from '../../core/invitations';

export function saveFile(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export async function renderCard(card: Invitation) {
  card = restoreCard(card);
  if (card.site) throw Error('Use the hosted invitation preview for this design.');
  const image = new Image();
  image.src = 'assets/images/' + card.theme + '.webp';
  await image.decode();
  await Promise.all(['500 34px Inter','500 49px "Playfair Display"','italic 500 142px "Cormorant Garamond"']
    .map(font=>document.fonts.load(font)));
  const canvas = document.createElement('canvas');
  canvas.width=1200;
  canvas.height=1800;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0,1200,1800);
  ctx.textAlign='center';
  const dark = card.theme==='swans' || card.theme==='jali';
  ctx.fillStyle=dark ? '#fff8e3' : card.theme==='coast' ? '#153f52' : card.theme==='garden' ? '#622535' : '#634229';
  const middle=dark || card.theme==='coast' ? 776 : card.theme==='palace' ? 755 : 910;
  const line=(text:string, font:string, y:number) => {
    ctx.font=font;
    ctx.fillText(text,600,y,870);
  };
  line(card.occasion.toUpperCase(),'500 34px Inter',middle-265);
  line(card.names,card.theme==='linen'?'500 108px "Playfair Display"':'italic 500 142px "Cormorant Garamond"',middle-80);
  seal(ctx,600,middle-6,53,dark?'#ffda99':'#ac7638');
  const date = new Date(card.date+'T'+card.time);
  const greeting = card.occasion === 'Greeting Card';
  const stamp = date.toLocaleDateString('en-IN',{dateStyle:'long'}) +
    (greeting ? '' : ' · ' + date.toLocaleTimeString('en-IN',{timeStyle:'short'}));
  line(stamp,'500 49px "Playfair Display"',middle+100);
  line(card.venue,'500 46px "Playfair Display"',middle+184);
  line(greeting?card.message:card.address,'400 31px Inter',middle+247);
  return canvas;
}

export async function downloadCard(card: Invitation) {
  const canvas = await renderCard(card);
  canvas.toBlob(blob=>{if(blob) saveFile(blob,'invitation.png');});
}
