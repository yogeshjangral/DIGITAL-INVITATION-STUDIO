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

export const library = [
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
  template: string;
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

// Keep bookmarks and stored events usable without rewriting the local database.
export function designId(id: string) {
  switch (id) {
    case 'swan-serenade':
    case 'ruby-hour': return 'petals-on-pichola';
    case 'pastel-riviera': return 'lemon-tide';
    case 'moonlit-jali':
    case 'niqah': return 'eight-stars-at-dusk';
    default: return id;
  }
}

export function restoreCard(card: Invitation): Invitation {
  const scene: string = card.scene, theme: string = card.theme;
  const lake = card.template==='ruby-hour', nikah = card.template==='niqah';
  return {
    ...card, template: designId(card.template),
    scene: scene==='riviera' ? 'coast' : scene==='lanterns' ? 'jali' :
      lake && scene==='dance' ? 'swans' : card.scene,
    theme: theme==='riviera' ? 'coast' : lake && theme==='garden' ? 'swans' :
      nikah && theme==='palace' ? 'jali' : card.theme,
  };
}

export function sample(id = 'royal-wedding'): Invitation {
  id = designId(id);
  const design = library.find(item => item.id === id) ?? library[0];
  const names: Record<string, string> = {
    'lemon-tide': 'Elena & Luca', 'eight-stars-at-dusk': 'Amina & Yusuf', 'midnight-vows': 'Mira & Dev', 'petals-on-pichola': 'Ishani & Arjun', 'royal-wedding': 'Ananya & Vihaan', 'modern-minimal': 'Alex & Sara', 'luxury-floral': 'Nina & Kabir',
    birthday: 'Maya turns 21', anniversary: 'Aarav & Meera', 'baby-shower': 'A little one', other: 'Summer soirée',
    greeting: 'Happy New Year!',
  };
  const coast = design.id === 'lemon-tide';
  const niqah = design.id === 'eight-stars-at-dusk';
  const landscape = coast ? 'coast' : niqah ? 'jali' : design.id==='petals-on-pichola' ? 'swans' : null;
  const greeting = id === 'greeting';
  const dance = ['Wedding','Engagement','Reception','Anniversary'].includes(design.category);
  return {
    template: design.id, names: names[design.id], occasion: niqah ? 'Nikah' : design.category,
    theme: landscape ?? (design.id === 'royal-wedding' ? 'palace' : ['modern-minimal','midnight-vows'].includes(design.id) ? 'linen' : 'garden'),
    scene: landscape ?? (dance ? 'dance' : 'cake'), date: coast ? '2027-06-12' : greeting ? '2028-01-01' : '2027-12-12', time:'18:00',
    venue: coast ? 'Villa Bellavista' : greeting ? 'With love' : 'Lake Pichola', address: coast ? 'Portofino, Italy' : greeting ? '' : 'Udaipur, Rajasthan',
    message: greeting ? 'Wishing you a year filled with joy.' : 'Come celebrate with us. We would love to share this evening with you.',
    dress: greeting ? '' : 'Festive attire', schedule: niqah ? '6 pm · Nikah\n8 pm · Walima dinner' : greeting ? '' : '6 pm · Welcome\n7 pm · Dinner\n8 pm · Dancing',
    faq: '', wishlist: '', photo: '', music: isVideoTemplate(design.id), rsvp: !greeting, plusOne: !greeting,
  };
}

export interface Reply { name: string; attending: number; plusOne: number; note: string; }
export const termsVersion = publication.version;
export interface SavedEvent { blocked?: number; id: string; card: Invitation; published: number; replies: Reply[]; }
export interface Account { name: string; email: string; admin: number; }
export interface Ticket {
  id: string; email: string; subject: string; message: string; status: string;
  messages: { author: string; message: string }[];
}
