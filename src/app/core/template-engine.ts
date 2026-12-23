import { products } from './product-release.mjs';
const profile = Object.freeze({
  renderer: 'invitation-v1',
  languages: Object.freeze(['en']),
  sections: Object.freeze(['opening','card','message','photo','location','schedule','dress','faq','wishlist','rsvp']),
  // These are legacy review designs. No paid package or add-on has been assigned.
  packages: Object.freeze([]),
  addOns: Object.freeze([]),
  themes: Object.freeze(['palace','linen','garden','coast','swans','jali'] as const),
  scenes: Object.freeze(['dance','cake','coast','swans','jali'] as const),
  required: Object.freeze(['names','occasion','venue','date','time'] as const),
  optional: Object.freeze(['address','message','dress','schedule','faq','wishlist'] as const),
  photoLimit: 1_000_000,
  reducedMotion: 'details',
  ending: 'details',
});

type Theme = typeof profile.themes[number];
type Scene = typeof profile.scenes[number];

export type Tier = 'Standard'|'Premium';
export interface Website {
  gallery: string[];
  galleryRights?: boolean;
  palette?: 'midnight'|'lagoon';
  layout?: 'art-first'|'names-first';
  type?: 'serif'|'sans-serif';
  monogram?: string;
  hindi?: string;
  question?: string;
  extraTitle?: string;
  extraText?: string;
  audio?: string;
  audioRights?: boolean;
}

// Unlisted releases still resolve for existing drafts and published invitations.
export function listedWebsite(id:string) {
  return products.some(product=>product.id===id && product.listed);
}

export const collections = products.flatMap(({collection,draft,id,tier})=>
  collection ? [{...draft,...collection,id,tier}] : []);

export function collectionFor(id:string) {
  return collections.find(row=>row.id===id);
}

function master(id:string, version:number, names:string, theme:Theme, scene:Scene, music=false, tier?:Tier) {
  const premium = tier === 'Premium';
  const rules = !tier ? profile : Object.freeze({
    ...profile, renderer: collectionFor(id) ? id+'-v1' : premium ? 'regatta-v1' : 'veranda-v1',
    packages:Object.freeze([tier]), languages:Object.freeze(premium ? ['en','hi'] : ['en']),
    themes:Object.freeze([theme]), scenes:Object.freeze([scene]),
    sections:Object.freeze([...profile.sections,'gallery',...(premium ? ['extra','question','audio'] : [])]),
  });
  const occasion=products.find(product=>product.id===id)?.draft.occasion;
  return Object.freeze({id,version,names,theme,scene,music,profile:rules,tier,occasion});
}

// Preserve old entries when adding a new version. A missing version on stored data always means v1.
export const masters = Object.freeze([
  ...products.map(({id,tier,draft})=>master(id,draft.templateVersion,draft.names,draft.theme,draft.scene,false,tier)),
  master('royal-wedding',1,'Ananya & Vihaan','palace','dance'),
  master('modern-minimal',1,'Alex & Sara','linen','dance'),
  master('luxury-floral',1,'Nina & Kabir','garden','dance'),
  master('petals-on-pichola',1,'Ishani & Arjun','swans','swans',true),
  master('lemon-tide',1,'Elena & Luca','coast','coast',true),
  master('eight-stars-at-dusk',1,'Amina & Yusuf','jali','jali',true),
  master('midnight-vows',1,'Mira & Dev','linen','dance',true),
  master('birthday',1,'Maya turns 21','garden','cake',true),
  master('anniversary',1,'Aarav & Meera','garden','dance'),
  master('baby-shower',1,'A little one','garden','cake'),
  master('other',1,'Summer soirée','garden','cake'),
  master('greeting',1,'Happy New Year!','garden','cake'),
]);

export function designId(id:string) {
  switch (id) {
    case 'swan-serenade':
    case 'ruby-hour': return 'petals-on-pichola';
    case 'pastel-riviera': return 'lemon-tide';
    case 'moonlit-jali':
    case 'niqah': return 'eight-stars-at-dusk';
    default: return id;
  }
}

export function resolveMaster(id:string, version=1) {
  return masters.find(item=>item.id===designId(id) && item.version===version);
}

export function currentMaster(id:string) {
  const versions = masters.filter(item=>item.id===designId(id));
  return versions.sort((a,b)=>b.version-a.version)[0];
}

export function requestedMaster(id:string, version?:string) {
  if (version === undefined) return currentMaster(id);
  if (typeof version !== 'string' || !/^[1-9]\d*$/.test(version)) return undefined;
  return resolveMaster(id,Number(version));
}

export const unavailable = 'This invitation version is unavailable. Please contact the studio.';

export function resolveStyle(data:{template:string;templateVersion?:number;theme:string;scene:string}) {
  const definition = resolveMaster(data.template,data.templateVersion);
  if (!definition) throw Error(unavailable);
  const lake = data.template==='ruby-hour';
  const theme = data.theme==='riviera' ? 'coast' : lake && data.theme==='garden' ? 'swans' :
    data.template==='niqah' && data.theme==='palace' ? 'jali' : data.theme;
  const scene = data.scene==='riviera' ? 'coast' : data.scene==='lanterns' ? 'jali' :
    lake && data.scene==='dance' ? 'swans' : data.scene;
  const paper = definition.profile.themes.find(value=>value===theme);
  const opening = definition.profile.scenes.find(value=>value===scene);
  if (!paper || !opening) throw Error(unavailable);
  return {template:definition.id, templateVersion:definition.version, theme:paper,scene:opening};
}

export function tierFor(id:string) {
  return resolveMaster(id)?.tier;
}

export function mp3Data(uri:string) {
  if (!uri.startsWith('data:audio/mpeg;base64,') || uri.length>2_000_023) return false;
  const base64=uri.slice(23);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length%4) return false;
  const bytes=atob(base64);
  let start=0;
  if (bytes.startsWith('ID3')) {
    if (bytes.length<10) return false;
    for(let i=6;i<10;i++) start=start*128+(bytes.charCodeAt(i)&127);
    start+=10;
  }
  const header=bytes.charCodeAt(start+1);
  return bytes.length>start+4 && bytes.charCodeAt(start)===255 && (header & 0xe6)===0xe2;
}

// Derive access from the pinned master. Never accept a client-supplied upgrade.
export function websiteOptions(id:string, version:number, site:Website|undefined, music:boolean, photo:string) {
  const tier = resolveMaster(id,version)?.tier;
  if (!tier) {
    if (site !== undefined) throw Error('This design has no website settings.');
    return undefined;
  }
  if (music || photo || !site || !Array.isArray(site.gallery)) throw Error('Check the website settings.');
  const limit = tier==='Premium' ? 6 : 3;
  if (site.gallery.length>limit || site.gallery.some(src=>typeof src!=='string' || src.length>400000 ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src))) throw Error('Check your gallery images.');
  const clean: Website = {gallery:[...site.gallery]};
  if (site.gallery.length && site.galleryRights!==true) throw Error('Confirm rights for this gallery.');
  if (typeof site.galleryRights==='boolean') clean.galleryRights=site.galleryRights;
  if (tier==='Premium') {
    if (!['lagoon','midnight'].includes(site.palette ?? '') ||
        !['art-first','names-first'].includes(site.layout ?? '') ||
        !['serif','sans-serif'].includes(site.type ?? '')) throw Error('Choose an available Premium style.');
    Object.assign(clean,{palette:site.palette,layout:site.layout,type:site.type});
    for (const [key,max] of [['monogram',6],['hindi',1000],['question',100],['extraTitle',60],['extraText',600]] as const) {
      const text=site[key];
      if (typeof text!=='string' || text.length>max) throw Error('Check your Premium text.');
      clean[key]=text;
    }
    if (typeof site.audio!=='string' || typeof site.audioRights!=='boolean' || (site.audio &&
      (!site.audioRights || !mp3Data(site.audio)))) {
      throw Error('Use a rights-confirmed MP3 up to 1.5 MB.');
    }
    clean.audio=site.audio;
    clean.audioRights=site.audioRights;
  }
  if (Object.keys(site).some(key=>!Object.hasOwn(clean,key))) throw Error('This option is unavailable for your package.');
  return clean;
}

export function websiteDraft(definition:ReturnType<typeof master>) {
  const product=products.find(p=>p.id===definition.id && p.draft.templateVersion===definition.version);
  if (!product || product.tier!==definition.tier) throw Error(unavailable);
  return structuredClone(product.draft);
}
