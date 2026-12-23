import type { Invitation } from './invitations';
import type { Tier, Website } from './template-engine';

export const products: readonly {
  id:string;
  name:string;
  tier:Tier;
  listed:boolean;
  position:number;
  style:string;
  color:string;
  alt:string;
  collection:null | {alt:string; kicker:string};
  draft:Invitation & {site:Website};
  artHash:string;
  pin:string;
}[];
export const paintings:ReadonlyMap<string,(context:CanvasRenderingContext2D,green:boolean)=>void>;
