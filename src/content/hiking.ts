import mountainTrailImg from '../assets/images/mountain_hike_trail_1795887832975.jpg';

export type HikingDifficulty = 'Easy' | 'Moderate' | 'Challenging' | 'Expedition';

export type HikingAchievementStatus = 'Summited' | 'Completed' | 'Attempted' | 'Planned';

export interface HikingEntry {
  slug: string;
  mountainName: string;
  title: string;
  region: string;
  elevation: string;
  distance: string;
  duration: string;
  difficulty: HikingDifficulty;
  dateHiked: string;
  achievementStatus: HikingAchievementStatus;
  experienceSummary: string;
  blogBody: string[];
  highlights: string[];
  imageUrl?: string;
  defaultImageUrl?: string;
  galleryImages?: string[];
  photoCaption: string;
  socialMemoriesUrl?: string;
  socialMemoriesLabel?: string;
  featured: boolean;
  editorialBadge: 'published' | 'draft';
  sortOrder: number;
}

export const HIKING_DIFFICULTIES: HikingDifficulty[] = [
  'Easy',
  'Moderate',
  'Challenging',
  'Expedition',
];

export const HIKING_ACHIEVEMENT_STATUSES: HikingAchievementStatus[] = [
  'Summited',
  'Completed',
  'Attempted',
  'Planned',
];

export const HIKING_ENTRIES: HikingEntry[] = [
  {
    slug: 'mountain-summit-log-template',
    mountainName: 'First Mountain Log (Template)',
    title: 'A Dedicated Space for Every Summit, Trail & Mountain Story',
    region: 'Mountain Range & Region (Update in Admin)',
    elevation: 'e.g. 2,850 m / 9,350 ft',
    distance: 'e.g. 9 km round trip',
    duration: 'e.g. 1 day · 5 hrs',
    difficulty: 'Moderate',
    dateHiked: 'Ready for First Climb',
    achievementStatus: 'Planned',
    experienceSummary:
      'This dedicated Hiking archive tracks mountain achievements, trail specifications, brief experience summaries, full climb stories, summit photography, and links to social media memories.',
    blogBody: [
      'Spending time on high mountain trails brings a clarity that is hard to replicate anywhere else. Each climb tests patience, endurance, and attention to the terrain.',
      'Whenever a new mountain is hiked or summited, you can log it directly from the Hiking tab in the Admin CMS—recording the mountain name, region, elevation, distance, difficulty, key highlights, your full blog-style experience, a summit photograph, and a direct link to Instagram reels or YouTube trek memories.',
      'Replace or hide this starter template entry anytime once your first authentic climb is ready to publish.',
    ],
    highlights: [
      'Structured mountain achievement tracking (Summited, Completed, Attempted, or Planned)',
      'Dedicated summit photo display with fullscreen inspection',
      'Direct link to Instagram reels, carousels, or YouTube trek memories',
    ],
    defaultImageUrl: mountainTrailImg,
    photoCaption:
      'Editorial ridge trail preview — replace with your own summit photograph from the Hiking tab in Admin.',
    socialMemoriesUrl: '',
    socialMemoriesLabel: 'See more hike memories on Instagram',
    featured: true,
    editorialBadge: 'draft',
    sortOrder: 10,
  },
];
