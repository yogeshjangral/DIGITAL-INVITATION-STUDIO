export function paintVenue(c:CanvasRenderingContext2D,premium:boolean,green:boolean,design:string){
  c.save(); (window as any).paintInvitation(c,green); c.restore();
}