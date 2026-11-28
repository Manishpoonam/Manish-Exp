import mountainTrailImg from '../assets/images/mountain_hike_trail_1795887832975.jpg';

export type JournalFormatGroup =
  | 'Stories & Writing'
  | 'Creative Work'
  | 'Notes & Updates';

export type JournalEntrySubtype =
  | 'Personal Life Story'
  | 'Mountain Hike'
  | 'Article'
  | 'Life Story'
  | 'Drawing'
  | 'Photography'
  | 'Product Update'
  | 'Notes & Reflections'
  | 'Note'
  | 'Behind the Scenes';

export type JournalLaneFilter =
  | 'All'
  | 'Personal Life Stories'
  | 'Mountains & Hikes'
  | 'Articles'
  | 'Drawings'
  | 'Books'
  | 'Notes & Reflections'
  | 'Product Updates'
  | 'Instagram & YouTube Memories';

export interface JournalEntry {
  slug: string;
  title: string;
  formatGroup: JournalFormatGroup;
  subtype: JournalEntrySubtype;
  date: string;
  readTimeOrMedium: string;
  excerpt: string;
  body: string[];
  tags: string[];
  featured: boolean;
  featuredOnHome: boolean;
  status: 'published' | 'draft';
  relatedProjectSlug?: string;
  imageUrl?: string;
  defaultImageUrl?: string;
  galleryImages?: string[];
  hikeLocation?: string;
  hikeElevation?: string;
  hikeDifficulty?: string;
  socialMemoriesUrl?: string;
  socialMemoriesLabel?: string;
  visual?: {
    kind: 'editorial-frame' | 'sketch-study';
    caption: string;
    isPlaceholder: boolean;
    tone: 'ivory' | 'sage' | 'terracotta' | 'forest';
  };
  externalMedia?: {
    platform: 'YouTube' | 'Instagram';
    url: string;
    embedId?: string;
    label: string;
    isPlaceholder: boolean;
  };
}

export interface ExternalMediaHighlight {
  id: string;
  platform: 'YouTube' | 'Instagram';
  title: string;
  description: string;
  date: string;
  platformUrl: string;
  youtubeEmbedId?: string;
  isPlaceholder: boolean;
}

export const JOURNAL_FILTERS: JournalLaneFilter[] = [
  'All',
  'Personal Life Stories',
  'Mountains & Hikes',
  'Articles',
  'Drawings',
  'Books',
  'Notes & Reflections',
  'Product Updates',
  'Instagram & YouTube Memories',
];

export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    slug: 'designing-a-quiet-digital-home',
    title: 'Why a personal website should feel like a quiet room, not a billboard',
    formatGroup: 'Stories & Writing',
    subtype: 'Article',
    date: '18 Nov 2026',
    readTimeOrMedium: '3 min read',
    excerpt:
      'Notes on stepping away from résumé templates to build a single space where engineering work, personal essays, and sketchbook studies belong together.',
    body: [
      'Most personal websites force an awkward choice early on: either look like a corporate SaaS landing page for one person, or look like an unstructured archive of links.',
      'For The Manish Experience, the goal was simpler and harder: create a calm editorial space where a recruiter can verify real work in thirty seconds, while someone curious about the person behind the work can linger over a story or a drawing.',
      'That meant resisting manufactured urgency. No animated counters, no invented testimonials, and no synthetic photography standing in for real life. Where authentic photos or documents are still being gathered, they are labelled openly.',
      'As new projects, community efforts, and creative entries are confirmed, this publication is designed to grow at the pace of real work rather than content calendars.',
    ],
    tags: ['Design Philosophy', 'Editorial Web', 'Personal Brand'],
    featured: true,
    featuredOnHome: true,
    status: 'published',
    relatedProjectSlug: 'the-manish-experience-v1',
    visual: {
      kind: 'editorial-frame',
      caption: 'Typography and spatial rhythm notes for The Manish Experience V1.',
      isPlaceholder: false,
      tone: 'sage',
    },
  },
  {
    slug: 'mountain-trails-and-summit-log',
    title: 'Mountain Trails & Summit Log — Ready for the First Recorded Climb',
    formatGroup: 'Stories & Writing',
    subtype: 'Mountain Hike',
    date: 'Draft · Ready for First Climb',
    readTimeOrMedium: 'Mountain Log · Blog Template',
    excerpt:
      'A living mountain journal dedicated to documenting new hikes and summits—complete with trail details, elevation, personal reflections, photography, and links to social media memories.',
    body: [
      'Hiking in the mountains has become one of the best ways to step away from screens, test endurance, and reset perspective. This dedicated lane inside the Life Journal is built to preserve every new trail and summit as a full blog-style story.',
      'Whenever a new mountain is climbed, a new Mountain Hike entry can be published directly from the Admin Panel—capturing the mountain location, summit elevation, trail difficulty or distance, a personal photograph from the climb, and the full story of the experience.',
      'Each mountain log also supports a direct link to Instagram reels, photo carousels, or YouTube trek vlogs so readers can explore more photos and video memories from the climb.',
    ],
    tags: ['Mountains', 'Hiking', 'Trail Log'],
    featured: false,
    featuredOnHome: true,
    status: 'draft',
    defaultImageUrl: mountainTrailImg,
    hikeLocation: 'Trailhead & Region (update in Admin)',
    hikeElevation: 'Summit altitude (e.g. 2,850 m)',
    hikeDifficulty: 'Grade & distance (e.g. Moderate · 9 km)',
    socialMemoriesUrl: '',
    socialMemoriesLabel: 'See more hike memories on Instagram',
    visual: {
      kind: 'editorial-frame',
      caption:
        'Editorial trail preview — replace with your own summit photograph from the Admin Panel whenever you log a climb.',
      isPlaceholder: true,
      tone: 'forest',
    },
  },
  {
    slug: 'botanical-architectural-sketch-study',
    title: 'Study 01 — Paper, Graphite & Warm Light (Sketchbook Slot)',
    formatGroup: 'Creative Work',
    subtype: 'Drawing',
    date: 'November 2026',
    readTimeOrMedium: 'Graphite & Ink Study · Placeholder Canvas',
    excerpt:
      'An interactive creative gallery slot prepared for original drawings, hand sketches, and personal photography from Manish’s sketchbook.',
    body: [
      'This entry demonstrates the Creative Work gallery and fullscreen Lightbox layout inside Journal.',
      'Once an authentic scan or photograph of Manish’s drawing is added, clicking the artwork opens an unobstructed full-screen view showing the medium, dimensions, date, and personal notes behind the piece.',
    ],
    tags: ['Sketchbook', 'Drawing', 'Visual Archive'],
    featured: false,
    featuredOnHome: true,
    status: 'draft',
    visual: {
      kind: 'sketch-study',
      caption: 'Creative placeholder canvas — ready for original scanned artwork or photography.',
      isPlaceholder: true,
      tone: 'ivory',
    },
  },
  {
    slug: 'v1-platform-launch-note',
    title: 'Release Note: Establishing the V1 Foundation',
    formatGroup: 'Notes & Updates',
    subtype: 'Product Update',
    date: '18 Nov 2026',
    readTimeOrMedium: 'V1.0 · Platform Note',
    excerpt:
      'Five public routes, an accessible colour system, click-to-load social embeds, and an honest contact delivery layer are now live.',
    body: [
      'The initial release establishes the five core pages—Home, Work, Journal, About, and Contact—alongside structured content files so future entries require zero layout rewrites.',
      'Next up: uploading the verified PDF résumé to public/resume/, replacing the hero portrait placeholder with an authentic photograph, and confirming the supporting details for EcoWare and community work.',
    ],
    tags: ['Release Note', 'Web Architecture'],
    featured: false,
    featuredOnHome: true,
    status: 'published',
    relatedProjectSlug: 'the-manish-experience-v1',
  },
  {
    slug: 'field-notes-and-quiet-moments',
    title: 'Life Story Slot — Reflections on Building & Serving Locally',
    formatGroup: 'Stories & Writing',
    subtype: 'Life Story',
    date: 'Draft · Pending Confirmation',
    readTimeOrMedium: 'Life Journal · Public Curated Draft',
    excerpt:
      'A curated public Life Journal slot reserved for personal reflections edited and chosen intentionally for public reading.',
    body: [
      'In keeping with the boundary between private journaling and public sharing, only stories intentionally rewritten and selected for public readers appear here.',
      '[Authentic personal story and supporting travel or community photographs to be added by Manish.]',
    ],
    tags: ['Life Journal', 'Reflections'],
    featured: false,
    featuredOnHome: false,
    status: 'draft',
    relatedProjectSlug: 'community-social-impact-initiative',
    visual: {
      kind: 'editorial-frame',
      caption: 'Life Story photography slot — awaiting authentic photograph.',
      isPlaceholder: true,
      tone: 'terracotta',
    },
  },
  {
    slug: 'behind-the-scenes-journal-curation',
    title: 'Behind the Scenes: Keeping a Public Journal Without Noise',
    formatGroup: 'Notes & Updates',
    subtype: 'Behind the Scenes',
    date: '17 Nov 2026',
    readTimeOrMedium: 'Editorial Note',
    excerpt:
      'Why this site separates private daily notes from a small, curated set of public entries—and avoids embedding heavy external trackers.',
    body: [
      'A public journal works best when every entry earns its place. Instead of automatically mirroring every social post or exposing raw private notes, each published piece goes through deliberate selection.',
      'Even external Instagram and YouTube features stay dormant behind a lightweight preview until a visitor deliberately clicks to load them.',
    ],
    tags: ['Curation', 'Privacy'],
    featured: false,
    featuredOnHome: false,
    status: 'published',
  },
];

export const EXTERNAL_MEDIA_HIGHLIGHTS: ExternalMediaHighlight[] = [
  {
    id: 'yt-slot-1',
    platform: 'YouTube',
    title: 'Selected YouTube Video / Playlist Slot',
    description:
      'Click-to-load YouTube container. No external iframe or tracking scripts load until you explicitly click Load Video Preview.',
    date: 'Pending verified video ID',
    platformUrl: 'https://www.youtube.com/',
    isPlaceholder: true,
  },
  {
    id: 'ig-slot-1',
    platform: 'Instagram',
    title: 'Selected Instagram Permalink Entry',
    description:
      'Manual curated Instagram post reference. Preserves direct attribution back to the original post without scraping or auto-syncing.',
    date: 'Pending verified permalink',
    platformUrl: 'https://www.instagram.com/',
    isPlaceholder: true,
  },
];
