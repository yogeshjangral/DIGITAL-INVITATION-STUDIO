import { Invitation } from '../../core/invitations';

export function saveFile(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export async function renderCard(card: Invitation) {
  const image = new Image();
  image.src = 'assets/images/' + card.theme + '.webp';
  await image.decode();
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width=1200;
  canvas.height=1800;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0,1200,1800);
  ctx.textAlign='center';
  ctx.fillStyle=card.theme === 'riviera' ? '#674133' : card.theme === 'garden' ? '#622535' : '#634229';
  const middle=card.theme==='riviera'?717:card.theme==='palace'?755:910;
  const line=(text:string, font:string, y:number) => {
    ctx.font=font;
    ctx.fillText(text,600,y,870);
  };
  line(card.occasion.toUpperCase(),'500 34px Inter',middle-265);
  line(card.names,card.theme==='linen'?'500 108px "Playfair Display"':'italic 500 142px "Cormorant Garamond"',middle-80);
  line('✦','42px Georgia',middle+10);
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
