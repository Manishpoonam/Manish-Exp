export interface NavItem {
  label: string;
  path: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { label: 'Home', path: '/' },
  { label: 'Work', path: '/work' },
  { label: 'Blog', path: '/blog' },
  { label: 'Journal', path: '/journal' },
  { label: 'Hiking', path: '/hiking' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];
