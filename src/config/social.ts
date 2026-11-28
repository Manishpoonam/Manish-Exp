export interface SocialProfile {
  id: 'email' | 'github' | 'linkedin' | 'instagram' | 'youtube';
  label: string;
  handleOrAddress: string;
  href: string;
  verified: boolean;
  note?: string;
}

export const VERIFIED_EMAIL = 'manishkumarkashyap14@gmail.com';

export const SOCIAL_PROFILES: SocialProfile[] = [
  {
    id: 'email',
    label: 'Email',
    handleOrAddress: VERIFIED_EMAIL,
    href: `mailto:${VERIFIED_EMAIL}`,
    verified: true,
  },
  {
    id: 'github',
    label: 'GitHub',
    handleOrAddress: '[GitHub handle pending confirmation]',
    href: 'https://github.com/',
    verified: false,
    note: 'Update href in src/config/social.ts once exact GitHub profile URL is confirmed.',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handleOrAddress: '[LinkedIn profile pending confirmation]',
    href: 'https://www.linkedin.com/',
    verified: false,
    note: 'Update href in src/config/social.ts once exact LinkedIn profile URL is confirmed.',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handleOrAddress: '[Instagram handle pending confirmation]',
    href: 'https://www.instagram.com/',
    verified: false,
    note: 'Used for manual permalink entries in Journal.',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handleOrAddress: '[YouTube channel pending confirmation]',
    href: 'https://www.youtube.com/',
    verified: false,
    note: 'Used for click-to-load video and playlist entries in Journal.',
  },
];

export const RESUME_CONFIG = {
  expectedPublicPath: '/resume/Manish-Kumar-Kashyap-Resume.pdf',
  fileName: 'Manish-Kumar-Kashyap-Resume.pdf',
};
