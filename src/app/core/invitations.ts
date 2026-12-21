import { type Website, websiteDraft, websiteOptions, currentMaster, designId, resolveMaster, resolveStyle, unavailable } from './template-engine';
export { designId } from './template-engine';
import publication from './publication.json';

export const invitations = [
  { id: 'royal-wedding', name: 'Royal Wedding', category: 'Wedding', alt: 'Gold floral arch over an ivory palace illustration' },
  { id: 'modern-minimal', name: 'Modern Minimal', category: 'Engagement', alt: 'Ivory arched stationery with gold rings and sage leaves' },
  { id: 'luxury-floral', name: 'Luxury Floral', category: 'Reception', alt: 'Blush roses and foliage on cream stationery' },
] as const;

export const occasions = [
  { id: 'wedding', name: 'Wedding', description: 'For your vows' },
  { id: 'birthday', name: 'Birthday', description: 'Make a wish' },
  { id: 'engagement', name: 'Engagement', description: 'Celebrate the yes' },
  { id: 'anniversary', name: 'Anniversary', description: 'Another year together' },
  { id: 'reception', name: 'Reception', description: 'Dinner and dancing' },
  { id: 'baby-shower', name: 'Baby Shower', description: 'A little one on the way' },
  { id: 'religious', name: 'Religious', description: 'Gather in prayer' },
  { id: 'corporate', name: 'Corporate', description: 'Bring your team together' },
  { id: 'other', name: 'Other Celebrations', description: 'Every reason to gather' },
] as const;

export const illustratedTemplates = [
  { id: 'petals-on-pichola', name: 'Petals on Pichola', category: 'Wedding', alt: 'Three folded water lilies unfurl across a rose lake at sunset' },
  { id: 'lemon-tide', name: 'Lemon Tide', category: 'Wedding', alt: 'A cream sail gliding past a painted harbour framed by lemon trees' },
  { id: 'eight-stars-at-dusk', name: 'Eight Stars at Dusk', category: 'Wedding', alt: 'Eight inlaid stars light up above a teal skyline and a gold mosaic' },
] as const;

export const videoTemplates = [
  ...illustratedTemplates,
  { id: 'midnight-vows', name: 'Midnight Vows', category: 'Wedding', alt: 'A waltz framed by gold orbits under a crescent moon' },
  { id: 'birthday', name: 'Candlelight', category: 'Birthday', alt: 'A coral gift box opening around a cake and floating balloons' },
] as const;

export function isVideoTemplate(id: string) {
  return videoTemplates.some(item => item.id === id);
}

export function videoSource(id: string) {
  return 'assets/videos/' + id + '.mp4';
}

export const websites = [
  { id: 'marigold-veranda', name: 'Marigold Veranda', category: 'Wedding', alt: 'A courtyard framed by bright garlands' },
  { id: 'moonlit-regatta', name: 'Moonlit Regatta', category: 'Birthday', alt: 'A folded sailboat on a lake under the moon' },
  { id: 'amber-stepwell', name: 'Amber Stepwell', category: 'Wedding', alt: 'Golden arches above a stepped pool at dusk' },
  { id: 'kite-picnic', name: 'Kite Picnic', category: 'Birthday', alt: 'Patchwork diamond kites over a hilltop picnic' },
  { id: 'citrus-arcade', name: 'Citrus Arcade', category: 'Engagement', alt: 'Orange branches around two linked rings in a sunlit arch' },
  { id: 'jazz-atrium', name: 'Jazz Atrium', category: 'Reception', alt: 'A brass fan above a grand piano and a tiled dance floor' },
  { id: 'orbit-of-roses', name: 'Orbit of Roses', category: 'Anniversary', alt: 'A pair of orbiting gold bands surrounded by crimson roses' },
  { id: 'cloud-cradle', name: 'Cloud Cradle', category: 'Baby Shower', alt: 'A crescent cradle suspended above soft banks of clouds' },
  { id: 'evening-lamps', name: 'Evening Lamps', category: 'Religious', alt: 'Three glowing oil lamps framed by a lotus pattern' },
  { id: 'summit-lines', name: 'Summit Lines', category: 'Corporate', alt: 'An angular city skyline rising behind a glass conference hall' },
  { id: 'harvest-table', name: 'Harvest Table', category: 'Other Celebrations', alt: 'A long supper table with pears, candles and leafy boughs' },
] as const;

export const library = [
  ...websites,
  ...invitations,
  ...videoTemplates,
  { id: 'anniversary', name: 'Golden Toast', category: 'Anniversary', alt: 'Champagne flutes' },
  { id: 'baby-shower', name: 'Little Wonder', category: 'Baby Shower', alt: 'Rose, sage and gold balloons' },
  { id: 'other', name: 'A Little Joy', category: 'Other Celebrations', alt: 'Ribbon and gift' },
  { id: 'greeting', name: 'With Love', category: 'Greeting Card', alt: 'Bouquet of roses' },
] as const;

export function artwork(id: string) {
  if (isVideoTemplate(id)) return 'assets/videos/' + id + '.webp';
  return 'assets/images/' + (invitations.some(i => i.id === id) ? id :
    'art-' + (id === 'greeting' ? 'bouquet' : id)) + '.webp';
}

export interface Invitation {
  guestInfo?: {deadline:number|null; closed:boolean; photos:boolean; gallery:string[]; key?:string};
  template: string;
  templateVersion: number;
  site?: Website;
  names: string;
  occasion: string;
  theme: 'palace' | 'linen' | 'garden' | 'coast' | 'swans' | 'jali';
  scene: 'dance' | 'cake' | 'jali' | 'coast' | 'swans';
  date: string;
  time: string;
  venue: string;
  address: string;
  message: string;
  dress: string;
  schedule: string;
  faq: string;
  wishlist: string;
  photo: string;
  music: boolean;
  rsvp: boolean;
  plusOne: boolean;
}

export function restoreCard(card: Omit<Invitation,'templateVersion'> & {templateVersion?:number}): Invitation {
  const style = resolveStyle(card);
  const site = websiteOptions(style.template,style.templateVersion,card.site,card.music,card.photo);
  return {...card,...style,...(site ? {site} : {})};
}

export function sample(id = 'royal-wedding', version?:number): Invitation {
  id = designId(id);
  const design = library.find(item => item.id === id);
  const definition = version === undefined ? currentMaster(id) : resolveMaster(id, version);
  if (!design || !definition) throw Error(unavailable);
  if (definition.tier) return websiteDraft(definition);
  const coast = design.id === 'lemon-tide';
  const niqah = design.id === 'eight-stars-at-dusk';
  const greeting = id === 'greeting';
  return {
    template: design.id, templateVersion:definition.version, names:definition.names, occasion: niqah ? 'Nikah' : design.category,
    theme: definition.theme, scene: definition.scene, date: coast ? '2027-06-12' : greeting ? '2028-01-01' : '2027-12-12', time:'18:00',
    venue: coast ? 'Villa Bellavista' : greeting ? 'With love' : 'Lake Pichola', address: coast ? 'Portofino, Italy' : greeting ? '' : 'Udaipur, Rajasthan',
    message: greeting ? 'Wishing you a year filled with joy.' : 'Come celebrate with us. We would love to share this evening with you.',
    dress: greeting ? '' : 'Festive attire', schedule: niqah ? '6 pm · Nikah\n8 pm · Walima dinner' : greeting ? '' : '6 pm · Welcome\n7 pm · Dinner\n8 pm · Dancing',
    faq: '', wishlist: '', photo: '', music: definition.music, rsvp: !greeting, plusOne: !greeting,
  };
}

export interface Reply { name: string; attending: number; plusOne: number; note: string; }
export const termsVersion = publication.version;
export interface SavedEvent { requiresOrder?:boolean; views?:{enabled:number;total:number}; awaiting?:number; restricted?:number; schedule?:{due:number;zone:string;failed:number}; updated: number; hasDraft?: boolean; unavailable?: boolean; blocked?: number; id: string; card: Invitation; published: number; replies: Reply[]; }
export interface Account { integrated?:boolean; id?:string; name: string; email: string; admin: number; }
export interface Ticket {
  id: string; email: string; subject: string; message: string; status: string;
  messages: { author: string; message: string }[];
}
