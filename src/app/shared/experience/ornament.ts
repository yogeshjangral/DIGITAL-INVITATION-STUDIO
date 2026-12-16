// Three folded petals. The SVG faces, PNG and film use the same silhouette.
export const petalSeal = 'M0 4Q-14 -9 0 -21Q14 -9 0 4ZM-2 14Q-21 13 -24 -7Q-5 -4 -2 14ZM2 14Q5 -4 24 -7Q21 13 2 14ZM0 15L4 19L0 23L-4 19Z';

export function seal(ctx: CanvasRenderingContext2D, x:number, y:number, size:number, color:string) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/48,size/48);
  ctx.fillStyle=color;
  ctx.fill(new Path2D(petalSeal));
  ctx.restore();
}
