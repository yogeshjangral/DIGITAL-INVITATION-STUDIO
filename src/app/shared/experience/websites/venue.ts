import { paintings } from '../../../core/product-release.mjs';

export function paintVenue(c:CanvasRenderingContext2D,premium:boolean,green=false,design='') {
  const paint=paintings.get(design || (premium?'moonlit-regatta':'marigold-veranda'));
  if (!paint) throw Error('Unknown invitation artwork');
  c.save();
  try {
    c.beginPath();
    c.rect(0,0,720,480);
    c.clip();
    paint(c,green);
  } finally { c.restore(); }
}
