export const invitations = [
  { id: 'royal-wedding', name: 'Royal Wedding', category: 'Wedding', alt: 'Gold floral arch over an ivory palace illustration' },
  { id: 'modern-minimal', name: 'Modern Minimal', category: 'Engagement', alt: 'White arched stationery with minimalist serif lettering' },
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

export const videoTemplates = [
  { id: 'ruby-hour', name: 'Ruby Hour', category: 'Wedding', alt: 'A midnight waltz under crystal lights and ruby curtains' },
  { id: 'pastel-riviera', name: 'Pastel Riviera', category: 'Wedding', alt: 'Blush satin bow and a monogram seal on a watercolor seaside terrace' },
  { id: 'niqah', name: 'Niqah', category: 'Wedding', alt: 'Gold sky lanterns rising above a moonlit Nikah ceremony' },
  { id: 'midnight-vows', name: 'Midnight Vows', category: 'Wedding', alt: 'A moonlit wedding dance on a sapphire stage' },
  { id: 'birthday', name: 'Candlelight', category: 'Birthday', alt: 'A candlelit cake on a rose gold stage' },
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
  { id: 'baby-shower', name: 'Little Wonder', category: 'Baby Shower', alt: 'Balloons and teddy bear' },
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
  theme: 'palace' | 'linen' | 'garden' | 'riviera';
  scene: 'dance' | 'cake' | 'lanterns' | 'riviera';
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

export function sample(id = 'royal-wedding'): Invitation {
  const design = library.find(item => item.id === id) ?? library[0];
  const names: Record<string, string> = {
    'pastel-riviera': 'Elena & Luca', niqah: 'Amina & Yusuf', 'midnight-vows': 'Mira & Dev', 'ruby-hour': 'Ishani & Arjun', 'royal-wedding': 'Ananya & Vihaan', 'modern-minimal': 'Alex & Sara', 'luxury-floral': 'Nina & Kabir',
    birthday: 'Maya turns 21', anniversary: 'Aarav & Meera', 'baby-shower': 'A little one', other: 'Summer soirée',
    greeting: 'Happy New Year!',
  };
  const riviera = design.id === 'pastel-riviera';
  const niqah = design.id === 'niqah';
  const greeting = id === 'greeting';
  const dance = ['Wedding','Engagement','Reception','Anniversary'].includes(design.category);
  return {
    template: design.id, names: names[design.id], occasion: niqah ? 'Nikah' : design.category,
    theme: riviera ? 'riviera' : niqah || design.id === 'royal-wedding' ? 'palace' : ['modern-minimal','midnight-vows'].includes(design.id) ? 'linen' : 'garden',
    scene: riviera ? 'riviera' : niqah ? 'lanterns' : dance ? 'dance' : 'cake', date: riviera ? '2027-06-12' : greeting ? '2028-01-01' : '2027-12-12', time:'18:00',
    venue: riviera ? 'Villa Bellavista' : greeting ? 'With love' : 'Lake Pichola', address: riviera ? 'Portofino, Italy' : greeting ? '' : 'Udaipur, Rajasthan',
    message: greeting ? 'Wishing you a year filled with joy.' : 'Come celebrate with us. We would love to share this evening with you.',
    dress: greeting ? '' : 'Festive attire', schedule: niqah ? '6 pm · Nikah\n8 pm · Walima dinner' : greeting ? '' : '6 pm · Welcome\n7 pm · Dinner\n8 pm · Dancing',
    faq: '', wishlist: '', photo: '', music: isVideoTemplate(design.id), rsvp: !greeting, plusOne: !greeting,
  };
}

export interface Reply { name: string; attending: number; plusOne: number; note: string; }
export interface SavedEvent { id: string; card: Invitation; published: number; replies: Reply[]; }
export interface Account { name: string; email: string; admin: number; }
export interface Ticket {
  id: string; email: string; subject: string; message: string; status: string;
  messages: { author: string; message: string }[];
}
