import type React from 'react';
import {
  BookText,
  Briefcase,
  Home as HomeIcon,
  Inbox,
  LayoutDashboard,
  Milestone as MilestoneIcon,
  Mountain,
  PenSquare,
  Share2,
} from 'lucide-react';
import type {
  LiveBlogPost,
  LiveBookEntry,
  LiveExternalMedia,
  LiveHikingEntry,
  LiveJournalEntry,
  LiveMilestone,
  LiveProject,
} from '../../context/SiteDataContext';

export type CropAspectPreset = 'cover' | 'trail' | 'portrait' | 'book' | 'square' | 'gallery';

export type AdminTab =
  | 'overview'
  | 'inbox'
  | 'home'
  | 'projects'
  | 'blog'
  | 'journal'
  | 'hiking'
  | 'about'
  | 'social';

export const NAV_TABS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview & Assets', icon: LayoutDashboard },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'home', label: 'Home & Hero', icon: HomeIcon },
  { id: 'projects', label: 'Work & Projects', icon: Briefcase },
  { id: 'blog', label: 'Blog & SEO', icon: BookText },
  { id: 'journal', label: 'Journal & Media', icon: PenSquare },
  { id: 'hiking', label: 'Hiking', icon: Mountain },
  { id: 'about', label: 'About & Timeline', icon: MilestoneIcon },
  { id: 'social', label: 'Social & Footer', icon: Share2 },
];

export const FRONTEND_COVERAGE: Array<{
  route: string;
  pageTitle: string;
  sections: string;
  tab: AdminTab;
}> = [
  {
    route: '/',
    pageTitle: 'Home',
    sections:
      'Hero, Portrait, Introduction, Selected Work, Journey Timeline, Currently Exploring, Latest from Manish, Closing CTA',
    tab: 'home',
  },
  {
    route: '/work',
    pageTitle: 'Work & Case Studies',
    sections: 'Category filters, project previews, full case study pages, stack, outcomes & learning',
    tab: 'projects',
  },
  {
    route: '/blog',
    pageTitle: 'Blog & SEO Articles',
    sections:
      'Long-form articles with H1-H3 structure, On-Page SEO metadata, BlogPosting JSON-LD, categories & tags, dynamic XML sitemap',
    tab: 'blog',
  },
  {
    route: '/journal',
    pageTitle: 'Life Journal & Memories',
    sections:
      'Personal Life Stories, Mountains & Hikes, Articles, Drawings, Books & Reflections, Notes, Product Updates, Instagram & YouTube Memories',
    tab: 'journal',
  },
  {
    route: '/hiking',
    pageTitle: 'Hiking & Mountain Log',
    sections:
      'Mountain achievements, elevation & trail specs, experience summaries, climb blog stories, summit photos & social memories links',
    tab: 'hiking',
  },
  {
    route: '/about',
    pageTitle: 'About & Timeline',
    sections: 'Personal story, focus areas, education, approach, vertical journey timeline, résumé utility',
    tab: 'about',
  },
  {
    route: '/contact',
    pageTitle: 'Contact & Social',
    sections: 'Enquiry form, Firestore inbox persistence, verified social links, footer philosophy & privacy note',
    tab: 'social',
  },
];

export const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none';

export const LABEL_CLASS =
  'block text-xs font-medium text-[var(--ink-secondary)]';

export function createEmptyProject(): LiveProject {
  return {
    slug: `project-${Date.now().toString().slice(-6)}`,
    title: '',
    category: 'Digital Projects',
    shortDescription: '',
    role: '',
    period: 'November 2026',
    status: 'draft',
    visibilityStatus: 'hidden',
    statusNote: 'Draft · In Progress',
    featured: false,
    visual: {
      tone: 'forest',
      caption: '',
      isPlaceholder: true,
      aspectLabel: 'Project Preview',
    },
    imageUrl: '',
    visualAlt: '',
    galleryImages: [],
    galleryMeta: [],
    overview: '',
    problem: '',
    myRole: [''],
    implementation: {
      summary: '',
      stack: [],
      decisions: [],
      challenges: '',
    },
    outcome: {
      summary: '',
      deliverables: [],
      verifiedMetricsNote: '',
    },
    learning: '',
    liveUrl: '',
    githubUrl: '',
    demoVideoUrl: '',
    demoVideoSecondaryUrl: '',
    achievementLabel: '',
    achievementUrl: '',
    achievementImageUrl: '',
    documents: [],
    ctaLabel: '',
    ctaUrl: '',
    relatedJournalSlugs: [],
  };
}

export function createEmptyJournalEntry(): LiveJournalEntry {
  return {
    slug: `entry-${Date.now().toString().slice(-6)}`,
    title: '',
    formatGroup: 'Stories & Writing',
    subtype: 'Article',
    date: 'November 2026',
    readTimeOrMedium: '3 min read',
    excerpt: '',
    body: [''],
    tags: ['Reflection'],
    featured: false,
    featuredOnHome: false,
    status: 'draft',
    visibilityStatus: 'hidden',
    relatedProjectSlug: '',
    imageUrl: '',
    galleryImages: [],
    hikeLocation: '',
    hikeElevation: '',
    hikeDifficulty: '',
    socialMemoriesUrl: '',
    socialMemoriesLabel: '',
    visual: {
      kind: 'editorial-frame',
      caption: '',
      isPlaceholder: true,
      tone: 'sage',
    },
  };
}

export function createEmptyMountainHikeEntry(): LiveJournalEntry {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return {
    slug: `mountain-hike-${Date.now().toString().slice(-6)}`,
    title: '',
    formatGroup: 'Stories & Writing',
    subtype: 'Mountain Hike',
    date: formattedDate,
    readTimeOrMedium: '4 min read · Mountain Log',
    excerpt: '',
    body: [''],
    tags: ['Mountains', 'Hiking'],
    featured: false,
    featuredOnHome: true,
    status: 'published',
    visibilityStatus: 'published',
    relatedProjectSlug: '',
    imageUrl: '',
    galleryImages: [],
    hikeLocation: '',
    hikeElevation: '',
    hikeDifficulty: '',
    socialMemoriesUrl: '',
    socialMemoriesLabel: 'See more memories on Instagram',
    visual: {
      kind: 'editorial-frame',
      caption: '',
      isPlaceholder: true,
      tone: 'forest',
    },
  };
}

export function createEmptyMilestone(): LiveMilestone {
  return {
    id: `milestone-${Date.now().toString().slice(-6)}`,
    period: 'November 2026',
    title: '',
    category: 'Digital Craft',
    description: '',
    relatedSlug: '',
    relatedType: undefined,
    status: 'draft',
    visibility: 'public',
    featuredOnHome: false,
    sortOrder: 50,
  };
}

export function createEmptyExternalMedia(): LiveExternalMedia {
  return {
    id: `media-${Date.now().toString().slice(-6)}`,
    platform: 'YouTube',
    title: '',
    description: '',
    date: 'November 2026',
    platformUrl: 'https://www.youtube.com/',
    youtubeEmbedId: '',
    isPlaceholder: false,
    visibility: 'public',
  };
}

export function createEmptyHikingEntry(): LiveHikingEntry {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return {
    slug: `hike-${Date.now().toString().slice(-6)}`,
    mountainName: '',
    title: '',
    region: '',
    elevation: '',
    distance: '',
    duration: '',
    difficulty: 'Moderate',
    dateHiked: formattedDate,
    achievementStatus: 'Summited',
    experienceSummary: '',
    blogBody: [''],
    highlights: [''],
    imageUrl: '',
    galleryImages: [],
    photoCaption: '',
    socialMemoriesUrl: '',
    socialMemoriesLabel: 'See more memories on Instagram',
    featured: false,
    visibilityStatus: 'published',
    editorialBadge: 'published',
    sortOrder: 20,
  };
}

export function createEmptyBookEntry(): LiveBookEntry {
  return {
    id: `book-${Date.now().toString().slice(-6)}`,
    title: '',
    author: '',
    readingStatus: 'reading',
    reflections: '',
    dateLabel: '',
    coverImageUrl: '',
    visibility: 'public',
    sortOrder: 20,
  };
}

export function createEmptyBlogPost(defaultAuthor = 'Manish Kumar Kashyap'): LiveBlogPost {
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    slug: '',
    title: '',
    seoTitle: '',
    metaDescription: '',
    cardExcerpt: '',
    focusKeyword: '',
    secondaryKeywords: [],
    featuredImageUrl: '',
    featuredImageAlt: '',
    featuredImageCaption: '',
    featuredImageCredit: '',
    featuredImageLicense: '',
    featuredImageFocalPoint: 'center',
    author: defaultAuthor,
    authorBio:
      'Builder, writer, and lifelong learner sharing practical lessons across web engineering, products, community work, and mountain trails.',
    publishedDate: todayIso,
    updatedDate: todayIso,
    scheduledAt: '',
    category: 'Engineering & Web',
    tags: [],
    introduction: '',
    sections: [
      {
        id: 'section-1',
        headingLevel: 'h2',
        heading: '',
        body: '',
        imageUrl: '',
        imageAlt: '',
        imageCaption: '',
      },
    ],
    conclusionHeading: 'Key Takeaways & Conclusion',
    conclusion: '',
    relatedSlugs: [],
    relatedMode: 'hybrid',
    references: [],
    featured: false,
    status: 'draft',
    showToc: true,
    keyTakeaways: [],
    canonicalUrl: '',
    noindex: false,
    ogTitle: '',
    ogDescription: '',
    ogImageUrl: '',
    twitterCard: 'summary_large_image',
    faqs: [],
    seriesName: '',
    seriesPart: undefined,
  };
}
