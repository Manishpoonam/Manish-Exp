export interface MilestoneItem {
  id: string;
  period: string;
  title: string;
  category: string;
  description: string;
  relatedSlug?: string;
  relatedType?: 'work' | 'journal';
  status: 'confirmed' | 'draft';
  featuredOnHome: boolean;
}

export const MILESTONES: MilestoneItem[] = [
  {
    id: 'milestone-v1-launch',
    period: 'November 2026',
    title: 'Launched The Manish Experience (V1)',
    category: 'Digital Craft',
    description:
      'Designed and built a five-page personal platform bringing technical case studies, curated writing, and creative work into a single editorial home.',
    relatedSlug: 'the-manish-experience-v1',
    relatedType: 'work',
    status: 'confirmed',
    featuredOnHome: true,
  },
  {
    id: 'milestone-venture-exploration',
    period: '[Period Pending Confirmation]',
    title: 'EcoWare — Sustainable Venture Exploration',
    category: 'Products & Ventures',
    description:
      'Placeholder milestone for verified product and venture contributions around EcoWare once dates and supporting records are confirmed.',
    relatedSlug: 'ecoware-venture-study',
    relatedType: 'work',
    status: 'draft',
    featuredOnHome: true,
  },
  {
    id: 'milestone-community-work',
    period: '[Period Pending Confirmation]',
    title: 'Community & Social Impact Contributions',
    category: 'Community',
    description:
      'Placeholder milestone reserved for verified volunteering, NGO collaboration, and local community initiatives.',
    relatedSlug: 'community-social-impact-initiative',
    relatedType: 'work',
    status: 'draft',
    featuredOnHome: true,
  },
  {
    id: 'milestone-education',
    period: '[Period Pending Confirmation]',
    title: 'Academic & Foundational Learning',
    category: 'Education',
    description:
      'Reserved for verified degree details, institutions, and key academic milestones supplied by Manish.',
    status: 'draft',
    featuredOnHome: false,
  },
];
