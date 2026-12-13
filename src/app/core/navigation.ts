export interface NavigationLink {
  label: string;
  path: string;
  fragment?: string;
}

export const navigation: readonly NavigationLink[] = [
  { label: 'Home', path: '/' },
  { label: 'Explore Templates', path: '/templates' },
  { label: 'How It Works', path: '/', fragment: 'how-it-works' },
  { label: 'Pricing', path: '/', fragment: 'pricing' },
  { label: 'About Us', path: '/about' },
  { label: 'Contact', path: '/contact' },
];
