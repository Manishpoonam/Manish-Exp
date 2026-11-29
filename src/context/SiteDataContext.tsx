import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  OWNER_ADMIN_EMAIL,
} from '../lib/firebase';
import { SITE_CONFIG } from '../config/site';
import { SOCIAL_PROFILES } from '../config/social';
import {
  PROJECTS,
  type ProjectCaseStudy,
  type ProjectCategory,
  type ProjectDocumentLink,
  type ProjectDocumentType,
} from '../content/projects';
import {
  EXTERNAL_MEDIA_HIGHLIGHTS,
  JOURNAL_ENTRIES,
  type ExternalMediaHighlight,
  type JournalEntry,
} from '../content/journal';
import { MILESTONES, type MilestoneItem } from '../content/milestones';
import {
  HIKING_ENTRIES,
  type HikingAchievementStatus,
  type HikingDifficulty,
  type HikingEntry,
} from '../content/hiking';
import {
  DEFAULT_BOOK_ENTRIES,
  type BookEntry,
  type BookReadingStatus,
} from '../content/books';

export interface LiveSiteSettings {
  ownerName: string;
  brandTitle: string;
  heroHeadline: string;
  heroSupportingDescription: string;
  professionalFocusRole: string;
  professionalFocusTech: string;
  portraitImageUrl: string;
  portraitCaption: string;
  resumeExternalUrl: string;
  introHeading: string;
  introBody: string[];
  currentlyExploringTitle: string;
  currentlyExploringUpdated: string;
  currentlyExploringItems: Array<{ label: string; detail: string }>;
  closingCtaHeadline: string;
  closingCtaSubcopy: string;
  closingCtaButtonLabel: string;
  aboutStoryBody: string[];
  aboutStoryNote: string;
  aboutInterests: Array<{ title: string; detail: string }>;
  educationTitle: string;
  educationDetail: string;
  aboutApproachTitle: string;
  aboutApproachBody: string;
  philosophy: string;
  privacyNote: string;
  githubHandle: string;
  githubUrl: string;
  githubVerified: boolean;
  linkedinHandle: string;
  linkedinUrl: string;
  linkedinVerified: boolean;
  instagramHandle: string;
  instagramUrl: string;
  youtubeHandle: string;
  youtubeUrl: string;
}

export interface LiveProject extends ProjectCaseStudy {
  visibilityStatus: 'published' | 'hidden';
  imageUrl?: string;
}

export interface LiveJournalEntry extends JournalEntry {
  visibilityStatus: 'published' | 'hidden';
  imageUrl?: string;
}

export interface LiveMilestone extends MilestoneItem {
  visibility: 'public' | 'hidden';
  sortOrder: number;
}

export interface LiveExternalMedia extends ExternalMediaHighlight {
  visibility: 'public' | 'hidden';
}

export interface LiveHikingEntry extends HikingEntry {
  visibilityStatus: 'published' | 'hidden';
}

export interface LiveBookEntry extends BookEntry {
  visibility: 'public' | 'hidden';
}

export interface ContactEnquiryRecord {
  id: string;
  name: string;
  email: string;
  enquiryType: string;
  message: string;
  status: 'new' | 'read' | 'replied' | 'archived';
  createdAtText: string;
}

const DEFAULT_ABOUT_INTERESTS = [
  {
    title: 'Thoughtful Software & Product Craft',
    detail: 'Designing clean, fast interfaces and systems that respect human attention.',
  },
  {
    title: 'Sustainable & Grounded Ventures',
    detail:
      'Understanding how practical business models and real-world materials create durable value.',
  },
  {
    title: 'Community & Field Learning',
    detail: 'Collaborating with local initiatives and learning directly from people outside tech bubbles.',
  },
  {
    title: 'Drawing & Visual Observation',
    detail: 'Slowing down through sketching, photography, and written reflection.',
  },
  {
    title: 'Mountain Hiking & Trail Exploration',
    detail:
      'Stepping onto high-altitude trails, documenting new mountain climbs, and sharing field stories and memories.',
  },
];

function buildDefaultSiteSettings(): LiveSiteSettings {
  const gh = SOCIAL_PROFILES.find((p) => p.id === 'github');
  const li = SOCIAL_PROFILES.find((p) => p.id === 'linkedin');
  const ig = SOCIAL_PROFILES.find((p) => p.id === 'instagram');
  const yt = SOCIAL_PROFILES.find((p) => p.id === 'youtube');

  return {
    ownerName: SITE_CONFIG.ownerName,
    brandTitle: SITE_CONFIG.brandTitle,
    heroHeadline: SITE_CONFIG.hero.headline,
    heroSupportingDescription: SITE_CONFIG.hero.supportingDescription,
    professionalFocusRole: SITE_CONFIG.hero.professionalFocusRole,
    professionalFocusTech: SITE_CONFIG.hero.professionalFocusTech,
    portraitImageUrl: '',
    portraitCaption: SITE_CONFIG.hero.portraitCaption,
    resumeExternalUrl: '',
    introHeading: SITE_CONFIG.intro.heading,
    introBody: SITE_CONFIG.intro.body,
    currentlyExploringTitle: SITE_CONFIG.currentlyExploring.heading,
    currentlyExploringUpdated: SITE_CONFIG.currentlyExploring.updatedLabel,
    currentlyExploringItems: SITE_CONFIG.currentlyExploring.items,
    closingCtaHeadline: SITE_CONFIG.closingCta.headline,
    closingCtaSubcopy: SITE_CONFIG.closingCta.subcopy,
    closingCtaButtonLabel: SITE_CONFIG.closingCta.buttonLabel,
    aboutStoryBody: [
      'Every person’s trajectory is shaped by more than a single résumé headline. For me, that means moving between building practical digital products, learning how real ventures operate, showing up for local community initiatives, and keeping room for sketching and reflection.',
    ],
    aboutStoryNote:
      'Draft section: Additional personal chapters and biographical details can be updated directly from the Admin Panel without fabricated filler prose.',
    aboutInterests: DEFAULT_ABOUT_INTERESTS,
    educationTitle: '[Verified degree & institution pending]',
    educationDetail:
      'Academic qualifications and graduation dates are never invented and await formal confirmation.',
    aboutApproachTitle: 'How I approach my work',
    aboutApproachBody:
      'I prefer honest craftsmanship over loud presentation—shipping real, maintainable systems, staying open about what I am still learning, and making space for work that genuinely helps people.',
    philosophy: SITE_CONFIG.philosophy,
    privacyNote: SITE_CONFIG.privacyNote,
    githubHandle: gh?.handleOrAddress || '[GitHub handle pending confirmation]',
    githubUrl: gh?.href || 'https://github.com/',
    githubVerified: Boolean(gh?.verified),
    linkedinHandle: li?.handleOrAddress || '[LinkedIn profile pending confirmation]',
    linkedinUrl: li?.href || 'https://www.linkedin.com/',
    linkedinVerified: Boolean(li?.verified),
    instagramHandle: ig?.handleOrAddress || '[Instagram handle pending confirmation]',
    instagramUrl: ig?.href || 'https://www.instagram.com/',
    youtubeHandle: yt?.handleOrAddress || '[YouTube channel pending confirmation]',
    youtubeUrl: yt?.href || 'https://www.youtube.com/',
  };
}

function buildDefaultProjects(): LiveProject[] {
  return PROJECTS.map((p) => ({
    ...p,
    visibilityStatus: 'published',
    imageUrl: '',
  }));
}

function buildDefaultJournal(): LiveJournalEntry[] {
  return JOURNAL_ENTRIES.map((j) => ({
    ...j,
    visibilityStatus: 'published',
    imageUrl: '',
  }));
}

function buildDefaultMilestones(): LiveMilestone[] {
  return MILESTONES.map((m, idx) => ({
    ...m,
    visibility: 'public',
    sortOrder: (idx + 1) * 10,
  }));
}

function buildDefaultExternalMedia(): LiveExternalMedia[] {
  return EXTERNAL_MEDIA_HIGHLIGHTS.map((m) => ({
    ...m,
    visibility: 'public',
  }));
}

function buildDefaultHiking(): LiveHikingEntry[] {
  return HIKING_ENTRIES.map((h) => ({
    ...h,
    visibilityStatus: 'published',
    imageUrl: '',
  }));
}

function buildDefaultBooks(): LiveBookEntry[] {
  return DEFAULT_BOOK_ENTRIES.map((b) => ({
    ...b,
    visibility: 'public',
  }));
}

function mapSiteSettingsDoc(d: DocumentData): LiveSiteSettings {
  const defaults = buildDefaultSiteSettings();
  return {
    ownerName: String(d.ownerName || defaults.ownerName),
    brandTitle: String(d.brandTitle || defaults.brandTitle),
    heroHeadline: String(d.heroHeadline || defaults.heroHeadline),
    heroSupportingDescription: String(
      d.heroSupportingDescription || defaults.heroSupportingDescription
    ),
    professionalFocusRole: String(d.professionalFocusRole || defaults.professionalFocusRole),
    professionalFocusTech: String(d.professionalFocusTech || defaults.professionalFocusTech),
    portraitImageUrl: typeof d.portraitImageUrl === 'string' ? d.portraitImageUrl : '',
    portraitCaption: String(d.portraitCaption || defaults.portraitCaption),
    resumeExternalUrl: typeof d.resumeExternalUrl === 'string' ? d.resumeExternalUrl : '',
    introHeading: String(d.introHeading || defaults.introHeading),
    introBody: Array.isArray(d.introBody) ? d.introBody.map(String) : defaults.introBody,
    currentlyExploringTitle: String(d.currentlyExploringTitle || defaults.currentlyExploringTitle),
    currentlyExploringUpdated: String(
      d.currentlyExploringUpdated || defaults.currentlyExploringUpdated
    ),
    currentlyExploringItems: Array.isArray(d.currentlyExploringItems)
      ? d.currentlyExploringItems.map((item: { label?: string; detail?: string }) => ({
          label: String(item.label || ''),
          detail: String(item.detail || ''),
        }))
      : defaults.currentlyExploringItems,
    closingCtaHeadline: String(d.closingCtaHeadline || defaults.closingCtaHeadline),
    closingCtaSubcopy: String(d.closingCtaSubcopy || defaults.closingCtaSubcopy),
    closingCtaButtonLabel: String(d.closingCtaButtonLabel || defaults.closingCtaButtonLabel),
    aboutStoryBody: Array.isArray(d.aboutStoryBody)
      ? d.aboutStoryBody.map(String)
      : defaults.aboutStoryBody,
    aboutStoryNote:
      typeof d.aboutStoryNote === 'string' ? d.aboutStoryNote : defaults.aboutStoryNote,
    aboutInterests: Array.isArray(d.aboutInterests)
      ? d.aboutInterests.map((item: { title?: string; detail?: string }) => ({
          title: String(item.title || ''),
          detail: String(item.detail || ''),
        }))
      : defaults.aboutInterests,
    educationTitle: String(d.educationTitle || defaults.educationTitle),
    educationDetail: String(d.educationDetail || defaults.educationDetail),
    aboutApproachTitle: String(d.aboutApproachTitle || defaults.aboutApproachTitle),
    aboutApproachBody: String(d.aboutApproachBody || defaults.aboutApproachBody),
    philosophy: String(d.philosophy || defaults.philosophy),
    privacyNote: String(d.privacyNote || defaults.privacyNote),
    githubHandle: String(d.githubHandle || defaults.githubHandle),
    githubUrl: String(d.githubUrl || defaults.githubUrl),
    githubVerified: Boolean(d.githubVerified),
    linkedinHandle: String(d.linkedinHandle || defaults.linkedinHandle),
    linkedinUrl: String(d.linkedinUrl || defaults.linkedinUrl),
    linkedinVerified: Boolean(d.linkedinVerified),
    instagramHandle: String(d.instagramHandle || defaults.instagramHandle),
    instagramUrl: String(d.instagramUrl || defaults.instagramUrl),
    youtubeHandle: String(d.youtubeHandle || defaults.youtubeHandle),
    youtubeUrl: String(d.youtubeUrl || defaults.youtubeUrl),
  };
}

function mapProjectDoc(id: string, d: DocumentData): LiveProject {
  const isDraftNote = String(d.statusNote || '').toLowerCase().includes('draft');
  return {
    slug: String(d.slug || id),
    title: String(d.title || ''),
    category: d.category,
    shortDescription: String(d.shortDescription || ''),
    role: String(d.role || ''),
    period: String(d.period || ''),
    status: isDraftNote ? 'draft' : 'published',
    visibilityStatus: d.status === 'hidden' ? 'hidden' : 'published',
    statusNote: String(d.statusNote || 'Published'),
    featured: Boolean(d.featured),
    visual: {
      tone: d.visualTone || 'forest',
      caption: String(d.visualCaption || ''),
      isPlaceholder: Boolean(d.visualIsPlaceholder),
      aspectLabel: String(d.visualLabel || 'Project Preview'),
    },
    imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
    visualAlt: typeof d.visualAlt === 'string' ? d.visualAlt : '',
    galleryImages: Array.isArray(d.galleryImages)
      ? d.galleryImages.map(String).filter(Boolean).slice(0, 2)
      : [],
    galleryMeta: Array.isArray(d.galleryMeta)
      ? d.galleryMeta
          .slice(0, 2)
          .map((item: { alt?: unknown; caption?: unknown }) => ({
            alt: typeof item?.alt === 'string' ? item.alt : '',
            caption: typeof item?.caption === 'string' ? item.caption : '',
          }))
      : [],
    overview: String(d.overview || ''),
    problem: String(d.problem || ''),
    myRole: Array.isArray(d.myRole) ? d.myRole.map(String) : [],
    implementation: {
      summary: String(d.implementationSummary || ''),
      stack: Array.isArray(d.stack) ? d.stack.map(String) : [],
      decisions: Array.isArray(d.decisions) ? d.decisions.map(String) : [],
      challenges: String(d.challenges || ''),
    },
    outcome: {
      summary: String(d.outcomeSummary || ''),
      deliverables: Array.isArray(d.deliverables) ? d.deliverables.map(String) : [],
      verifiedMetricsNote: String(d.verifiedMetricsNote || ''),
    },
    learning: String(d.learning || ''),
    liveUrl: typeof d.liveUrl === 'string' && d.liveUrl ? d.liveUrl : undefined,
    githubUrl: typeof d.githubUrl === 'string' && d.githubUrl ? d.githubUrl : undefined,
    demoVideoUrl: typeof d.demoVideoUrl === 'string' ? d.demoVideoUrl : '',
    demoVideoSecondaryUrl:
      typeof d.demoVideoSecondaryUrl === 'string' ? d.demoVideoSecondaryUrl : '',
    achievementLabel: typeof d.achievementLabel === 'string' ? d.achievementLabel : '',
    achievementUrl: typeof d.achievementUrl === 'string' ? d.achievementUrl : '',
    achievementImageUrl: typeof d.achievementImageUrl === 'string' ? d.achievementImageUrl : '',
    documents: Array.isArray(d.documents)
      ? d.documents
          .slice(0, 4)
          .map((docItem: { title?: unknown; caption?: unknown; type?: unknown; url?: unknown }) => {
            const rawType = String(docItem?.type || 'Presentation');
            const type: ProjectDocumentType =
              rawType === 'Presentation' ||
              rawType === 'Report' ||
              rawType === 'Documentation' ||
              rawType === 'Design'
                ? rawType
                : 'Presentation';
            return {
              title: typeof docItem?.title === 'string' ? docItem.title : '',
              caption: typeof docItem?.caption === 'string' ? docItem.caption : '',
              type,
              url: typeof docItem?.url === 'string' ? docItem.url : '',
            } as ProjectDocumentLink;
          })
          .filter((docItem) => docItem.title && docItem.url)
      : [],
    ctaLabel: typeof d.ctaLabel === 'string' ? d.ctaLabel : '',
    ctaUrl: typeof d.ctaUrl === 'string' ? d.ctaUrl : '',
    relatedJournalSlugs: Array.isArray(d.relatedJournalSlugs)
      ? d.relatedJournalSlugs.map(String)
      : [],
  };
}

function mapJournalDoc(id: string, d: DocumentData): LiveJournalEntry {
  const editorialBadge = String(d.editorialBadge || 'published');
  const slug = String(d.slug || id);
  const matchingDefault = JOURNAL_ENTRIES.find((item) => item.slug === slug);
  const storedImageUrl = typeof d.imageUrl === 'string' ? d.imageUrl : '';
  return {
    slug,
    title: String(d.title || ''),
    formatGroup: d.formatGroup,
    subtype: d.subtype,
    date: String(d.date || ''),
    readTimeOrMedium: String(d.readTimeOrMedium || ''),
    excerpt: String(d.excerpt || ''),
    body: Array.isArray(d.body) ? d.body.map(String) : [],
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    featured: Boolean(d.featured),
    featuredOnHome: Boolean(d.featuredOnHome),
    status: editorialBadge === 'draft' ? 'draft' : 'published',
    visibilityStatus: d.status === 'hidden' ? 'hidden' : 'published',
    relatedProjectSlug:
      typeof d.relatedProjectSlug === 'string' && d.relatedProjectSlug
        ? d.relatedProjectSlug
        : undefined,
    imageUrl: storedImageUrl,
    defaultImageUrl: matchingDefault?.defaultImageUrl,
    galleryImages: Array.isArray(d.galleryImages)
      ? d.galleryImages.map(String).filter(Boolean).slice(0, 2)
      : [],
    hikeLocation: typeof d.hikeLocation === 'string' ? d.hikeLocation : '',
    hikeElevation: typeof d.hikeElevation === 'string' ? d.hikeElevation : '',
    hikeDifficulty: typeof d.hikeDifficulty === 'string' ? d.hikeDifficulty : '',
    socialMemoriesUrl: typeof d.socialMemoriesUrl === 'string' ? d.socialMemoriesUrl : '',
    socialMemoriesLabel: typeof d.socialMemoriesLabel === 'string' ? d.socialMemoriesLabel : '',
    visual:
      d.visualCaption ||
      storedImageUrl ||
      matchingDefault?.defaultImageUrl ||
      d.formatGroup === 'Creative Work' ||
      d.subtype === 'Mountain Hike'
        ? {
            kind: d.formatGroup === 'Creative Work' ? 'sketch-study' : 'editorial-frame',
            caption: String(d.visualCaption || ''),
            isPlaceholder: !storedImageUrl,
            tone: d.visualTone || (d.subtype === 'Mountain Hike' ? 'forest' : 'sage'),
          }
        : undefined,
  };
}

function mapMilestoneDoc(id: string, d: DocumentData): LiveMilestone {
  return {
    id: String(d.id || id),
    period: String(d.period || ''),
    title: String(d.title || ''),
    category: String(d.category || ''),
    description: String(d.description || ''),
    relatedSlug: typeof d.relatedSlug === 'string' && d.relatedSlug ? d.relatedSlug : undefined,
    relatedType:
      d.relatedType === 'work' || d.relatedType === 'journal' ? d.relatedType : undefined,
    status: d.status === 'confirmed' ? 'confirmed' : 'draft',
    visibility: d.visibility === 'hidden' ? 'hidden' : 'public',
    featuredOnHome: Boolean(d.featuredOnHome),
    sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 50,
  };
}

function mapExternalMediaDoc(id: string, d: DocumentData): LiveExternalMedia {
  return {
    id: String(d.id || id),
    platform: d.platform === 'Instagram' ? 'Instagram' : 'YouTube',
    title: String(d.title || ''),
    description: String(d.description || ''),
    date: String(d.date || ''),
    platformUrl: String(d.platformUrl || ''),
    youtubeEmbedId:
      typeof d.youtubeEmbedId === 'string' && d.youtubeEmbedId ? d.youtubeEmbedId : undefined,
    isPlaceholder: Boolean(d.isPlaceholder),
    visibility: d.visibility === 'hidden' ? 'hidden' : 'public',
  };
}

function mapHikingDoc(id: string, d: DocumentData): LiveHikingEntry {
  const slug = String(d.slug || id);
  const matchingDefault = HIKING_ENTRIES.find((item) => item.slug === slug);
  const storedImageUrl = typeof d.imageUrl === 'string' ? d.imageUrl : '';
  const rawDifficulty = String(d.difficulty || 'Moderate');
  const difficulty: HikingDifficulty =
    rawDifficulty === 'Easy' ||
    rawDifficulty === 'Moderate' ||
    rawDifficulty === 'Challenging' ||
    rawDifficulty === 'Expedition'
      ? rawDifficulty
      : 'Moderate';
  const rawAchievement = String(d.achievementStatus || 'Summited');
  const achievementStatus: HikingAchievementStatus =
    rawAchievement === 'Summited' ||
    rawAchievement === 'Completed' ||
    rawAchievement === 'Attempted' ||
    rawAchievement === 'Planned'
      ? rawAchievement
      : 'Summited';

  return {
    slug,
    mountainName: String(d.mountainName || ''),
    title: String(d.title || ''),
    region: String(d.region || ''),
    elevation: typeof d.elevation === 'string' ? d.elevation : '',
    distance: typeof d.distance === 'string' ? d.distance : '',
    duration: typeof d.duration === 'string' ? d.duration : '',
    difficulty,
    dateHiked: String(d.dateHiked || ''),
    achievementStatus,
    experienceSummary: String(d.experienceSummary || ''),
    blogBody: Array.isArray(d.blogBody) ? d.blogBody.map(String) : [],
    highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
    imageUrl: storedImageUrl,
    defaultImageUrl: matchingDefault?.defaultImageUrl,
    galleryImages: Array.isArray(d.galleryImages)
      ? d.galleryImages.map(String).filter(Boolean).slice(0, 2)
      : [],
    photoCaption: typeof d.photoCaption === 'string' ? d.photoCaption : '',
    socialMemoriesUrl: typeof d.socialMemoriesUrl === 'string' ? d.socialMemoriesUrl : '',
    socialMemoriesLabel: typeof d.socialMemoriesLabel === 'string' ? d.socialMemoriesLabel : '',
    featured: Boolean(d.featured),
    visibilityStatus: d.status === 'hidden' ? 'hidden' : 'published',
    editorialBadge: d.editorialBadge === 'draft' ? 'draft' : 'published',
    sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 50,
  };
}

function mapBookDoc(id: string, d: DocumentData): LiveBookEntry {
  const readingStatus: BookReadingStatus =
    d.readingStatus === 'finished' ? 'finished' : 'reading';
  return {
    id: String(d.id || id),
    title: String(d.title || ''),
    author: String(d.author || ''),
    readingStatus,
    reflections: String(d.reflections || ''),
    dateLabel: typeof d.dateLabel === 'string' ? d.dateLabel : '',
    coverImageUrl: typeof d.coverImageUrl === 'string' ? d.coverImageUrl : '',
    visibility: d.visibility === 'hidden' ? 'hidden' : 'public',
    sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 50,
  };
}

interface SiteDataContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;

  siteSettings: LiveSiteSettings;
  projects: LiveProject[];
  journalEntries: LiveJournalEntry[];
  milestones: LiveMilestone[];
  externalMedia: LiveExternalMedia[];
  hikingEntries: LiveHikingEntry[];
  books: LiveBookEntry[];
  contactMessages: ContactEnquiryRecord[];

  hasFirestoreSettings: boolean;
  firestoreProjectCount: number;
  firestoreJournalCount: number;
  firestoreMilestoneCount: number;
  firestoreMediaCount: number;
  firestoreHikingCount: number;
  firestoreBookCount: number;

  seedDefaultsToFirestore: () => Promise<void>;
  saveSiteSettings: (settings: LiveSiteSettings) => Promise<void>;
  upsertProject: (project: LiveProject) => Promise<void>;
  deleteProject: (slug: string) => Promise<void>;
  upsertJournalEntry: (entry: LiveJournalEntry) => Promise<void>;
  deleteJournalEntry: (slug: string) => Promise<void>;
  upsertMilestone: (milestone: LiveMilestone) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;
  upsertExternalMedia: (media: LiveExternalMedia) => Promise<void>;
  deleteExternalMedia: (id: string) => Promise<void>;
  upsertHikingEntry: (entry: LiveHikingEntry) => Promise<void>;
  deleteHikingEntry: (slug: string) => Promise<void>;
  upsertBook: (book: LiveBookEntry) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  submitContactToFirestore: (payload: {
    name: string;
    email: string;
    enquiryType: string;
    message: string;
  }) => Promise<void>;
  updateContactStatus: (
    id: string,
    status: 'new' | 'read' | 'replied' | 'archived'
  ) => Promise<void>;
  deleteContactMessage: (id: string) => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used inside SiteDataProvider');
  }
  return ctx;
}

export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [siteSettings, setSiteSettings] = useState<LiveSiteSettings>(buildDefaultSiteSettings);
  const [projects, setProjects] = useState<LiveProject[]>(buildDefaultProjects);
  const [journalEntries, setJournalEntries] = useState<LiveJournalEntry[]>(buildDefaultJournal);
  const [milestones, setMilestones] = useState<LiveMilestone[]>(buildDefaultMilestones);
  const [externalMedia, setExternalMedia] =
    useState<LiveExternalMedia[]>(buildDefaultExternalMedia);
  const [hikingEntries, setHikingEntries] = useState<LiveHikingEntry[]>(buildDefaultHiking);
  const [books, setBooks] = useState<LiveBookEntry[]>(buildDefaultBooks);
  const [contactMessages, setContactMessages] = useState<ContactEnquiryRecord[]>([]);

  const [hasFirestoreSettings, setHasFirestoreSettings] = useState(false);
  const [firestoreProjectCount, setFirestoreProjectCount] = useState(0);
  const [firestoreJournalCount, setFirestoreJournalCount] = useState(0);
  const [firestoreMilestoneCount, setFirestoreMilestoneCount] = useState(0);
  const [firestoreMediaCount, setFirestoreMediaCount] = useState(0);
  const [firestoreHikingCount, setFirestoreHikingCount] = useState(0);
  const [firestoreBookCount, setFirestoreBookCount] = useState(0);

  const isAdmin = Boolean(
    user && user.email === OWNER_ADMIN_EMAIL && user.emailVerified === true
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Optimized Firestore loading:
  // - Public visitors: lightweight one-time getDoc / getDocs reads (no persistent WebSocket overhead)
  // - Verified Admin: live real-time onSnapshot listeners across all collections + inbox
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    if (!isAdmin) {
      setContactMessages([]);

      Promise.allSettled([
        getDoc(doc(db, 'siteSettings', 'main')),
        getDocs(query(collection(db, 'projects'), where('status', '==', 'published'))),
        getDocs(query(collection(db, 'journal'), where('status', '==', 'published'))),
        getDocs(query(collection(db, 'milestones'), where('visibility', '==', 'public'))),
        getDocs(query(collection(db, 'externalMedia'), where('visibility', '==', 'public'))),
        getDocs(query(collection(db, 'hiking'), where('status', '==', 'published'))),
        getDocs(query(collection(db, 'books'), where('visibility', '==', 'public'))),
      ]).then(
        ([settingsRes, projectsRes, journalRes, milestonesRes, mediaRes, hikingRes, booksRes]) => {
          if (cancelled) return;

          if (settingsRes.status === 'fulfilled' && settingsRes.value.exists()) {
            setHasFirestoreSettings(true);
            setSiteSettings(mapSiteSettingsDoc(settingsRes.value.data()));
          } else {
            setHasFirestoreSettings(false);
          }

          if (projectsRes.status === 'fulfilled') {
            const snap = projectsRes.value;
            setFirestoreProjectCount(snap.size);
            setProjects(
              snap.empty
                ? buildDefaultProjects()
                : snap.docs.map((d) => mapProjectDoc(d.id, d.data()))
            );
          }

          if (journalRes.status === 'fulfilled') {
            const snap = journalRes.value;
            setFirestoreJournalCount(snap.size);
            setJournalEntries(
              snap.empty
                ? buildDefaultJournal()
                : snap.docs.map((d) => mapJournalDoc(d.id, d.data()))
            );
          }

          if (milestonesRes.status === 'fulfilled') {
            const snap = milestonesRes.value;
            setFirestoreMilestoneCount(snap.size);
            setMilestones(
              snap.empty
                ? buildDefaultMilestones()
                : snap.docs
                    .map((d) => mapMilestoneDoc(d.id, d.data()))
                    .sort((a, b) => a.sortOrder - b.sortOrder)
            );
          }

          if (mediaRes.status === 'fulfilled') {
            const snap = mediaRes.value;
            setFirestoreMediaCount(snap.size);
            setExternalMedia(
              snap.empty
                ? buildDefaultExternalMedia()
                : snap.docs.map((d) => mapExternalMediaDoc(d.id, d.data()))
            );
          }

          if (hikingRes.status === 'fulfilled') {
            const snap = hikingRes.value;
            setFirestoreHikingCount(snap.size);
            setHikingEntries(
              snap.empty
                ? buildDefaultHiking()
                : snap.docs
                    .map((d) => mapHikingDoc(d.id, d.data()))
                    .sort((a, b) => a.sortOrder - b.sortOrder)
            );
          }

          if (booksRes.status === 'fulfilled') {
            const snap = booksRes.value;
            setFirestoreBookCount(snap.size);
            setBooks(
              snap.empty
                ? buildDefaultBooks()
                : snap.docs
                    .map((d) => mapBookDoc(d.id, d.data()))
                    .sort((a, b) => a.sortOrder - b.sortOrder)
            );
          }
        }
      );

      return () => {
        cancelled = true;
      };
    }

    // Verified Admin real-time subscriptions
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'siteSettings', 'main'),
        (snap) => {
          if (snap.exists()) {
            setHasFirestoreSettings(true);
            setSiteSettings(mapSiteSettingsDoc(snap.data()));
          } else {
            setHasFirestoreSettings(false);
          }
        },
        (error) => console.warn('SiteSettings snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'projects')),
        (snap) => {
          setFirestoreProjectCount(snap.size);
          setProjects(snap.docs.map((d) => mapProjectDoc(d.id, d.data())));
        },
        (error) => console.warn('Projects snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'journal')),
        (snap) => {
          setFirestoreJournalCount(snap.size);
          setJournalEntries(snap.docs.map((d) => mapJournalDoc(d.id, d.data())));
        },
        (error) => console.warn('Journal snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'milestones')),
        (snap) => {
          setFirestoreMilestoneCount(snap.size);
          setMilestones(
            snap.docs
              .map((d) => mapMilestoneDoc(d.id, d.data()))
              .sort((a, b) => a.sortOrder - b.sortOrder)
          );
        },
        (error) => console.warn('Milestones snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'externalMedia')),
        (snap) => {
          setFirestoreMediaCount(snap.size);
          setExternalMedia(snap.docs.map((d) => mapExternalMediaDoc(d.id, d.data())));
        },
        (error) => console.warn('ExternalMedia snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'hiking')),
        (snap) => {
          setFirestoreHikingCount(snap.size);
          setHikingEntries(
            snap.docs
              .map((d) => mapHikingDoc(d.id, d.data()))
              .sort((a, b) => a.sortOrder - b.sortOrder)
          );
        },
        (error) => console.warn('Hiking snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'books')),
        (snap) => {
          setFirestoreBookCount(snap.size);
          setBooks(
            snap.docs
              .map((d) => mapBookDoc(d.id, d.data()))
              .sort((a, b) => a.sortOrder - b.sortOrder)
          );
        },
        (error) => console.warn('Books snapshot warning:', error.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc')),
        (snap) => {
          const mapped: ContactEnquiryRecord[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            const ts =
              d.createdAt && typeof d.createdAt.toDate === 'function'
                ? d.createdAt.toDate().toLocaleString()
                : 'Just now';
            return {
              id: docSnap.id,
              name: String(d.name || ''),
              email: String(d.email || ''),
              enquiryType: String(d.enquiryType || ''),
              message: String(d.message || ''),
              status: d.status || 'new',
              createdAtText: ts,
            };
          });
          setContactMessages(mapped);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'contactMessages');
        }
      )
    );

    return () => {
      cancelled = true;
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, isAdmin]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const saveSiteSettings = useCallback(async (settings: LiveSiteSettings) => {
    try {
      await setDoc(doc(db, 'siteSettings', 'main'), {
        ownerName: settings.ownerName.trim().slice(0, 120),
        brandTitle: settings.brandTitle.trim().slice(0, 120),
        heroHeadline: settings.heroHeadline.trim().slice(0, 240),
        heroSupportingDescription: settings.heroSupportingDescription.trim().slice(0, 600),
        professionalFocusRole: settings.professionalFocusRole.trim().slice(0, 160),
        professionalFocusTech: settings.professionalFocusTech.trim().slice(0, 240),
        portraitImageUrl: settings.portraitImageUrl.trim().slice(0, 1000),
        portraitCaption: settings.portraitCaption.trim().slice(0, 400),
        resumeExternalUrl: (settings.resumeExternalUrl || '').trim().slice(0, 1000),
        introHeading: settings.introHeading.trim().slice(0, 160),
        introBody: settings.introBody.map((p) => p.trim()).filter(Boolean).slice(0, 10),
        currentlyExploringTitle: settings.currentlyExploringTitle.trim().slice(0, 160),
        currentlyExploringUpdated: settings.currentlyExploringUpdated.trim().slice(0, 80),
        currentlyExploringItems: settings.currentlyExploringItems
          .map((item) => ({
            label: item.label.trim().slice(0, 120),
            detail: item.detail.trim().slice(0, 400),
          }))
          .filter((item) => item.label || item.detail)
          .slice(0, 6),
        closingCtaHeadline: settings.closingCtaHeadline.trim().slice(0, 200),
        closingCtaSubcopy: settings.closingCtaSubcopy.trim().slice(0, 500),
        closingCtaButtonLabel: settings.closingCtaButtonLabel.trim().slice(0, 80),
        aboutStoryBody: settings.aboutStoryBody.map((p) => p.trim()).filter(Boolean).slice(0, 10),
        aboutStoryNote: settings.aboutStoryNote.trim().slice(0, 400),
        aboutInterests: settings.aboutInterests
          .map((item) => ({
            title: item.title.trim().slice(0, 160),
            detail: item.detail.trim().slice(0, 400),
          }))
          .filter((item) => item.title || item.detail)
          .slice(0, 8),
        educationTitle: settings.educationTitle.trim().slice(0, 200),
        educationDetail: settings.educationDetail.trim().slice(0, 600),
        aboutApproachTitle: settings.aboutApproachTitle.trim().slice(0, 160),
        aboutApproachBody: settings.aboutApproachBody.trim().slice(0, 1000),
        philosophy: settings.philosophy.trim().slice(0, 500),
        privacyNote: settings.privacyNote.trim().slice(0, 500),
        githubHandle: settings.githubHandle.trim().slice(0, 120),
        githubUrl: settings.githubUrl.trim().slice(0, 300),
        githubVerified: Boolean(settings.githubVerified),
        linkedinHandle: settings.linkedinHandle.trim().slice(0, 120),
        linkedinUrl: settings.linkedinUrl.trim().slice(0, 300),
        linkedinVerified: Boolean(settings.linkedinVerified),
        instagramHandle: settings.instagramHandle.trim().slice(0, 120),
        instagramUrl: settings.instagramUrl.trim().slice(0, 300),
        youtubeHandle: settings.youtubeHandle.trim().slice(0, 120),
        youtubeUrl: settings.youtubeUrl.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
    }
  }, []);

  const upsertProject = useCallback(async (project: LiveProject) => {
    const rawSlug = project.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 128);
    const cleanSlug =
      rawSlug.length >= 2 ? rawSlug : `project-${Date.now().toString().slice(-6)}`;

    const validCategory: ProjectCategory =
      project.category === 'Digital Projects' ||
      project.category === 'Products & Ventures' ||
      project.category === 'Community & Social Impact' ||
      project.category === 'Experiments & Collaborations'
        ? project.category
        : 'Digital Projects';

    const validVisualTone: 'forest' | 'terracotta' | 'sage' | 'charcoal' =
      project.visual?.tone === 'forest' ||
      project.visual?.tone === 'terracotta' ||
      project.visual?.tone === 'sage' ||
      project.visual?.tone === 'charcoal'
        ? project.visual.tone
        : 'forest';

    const cleanTitle = (project.title || '').trim().slice(0, 160);

    try {
      await setDoc(doc(db, 'projects', cleanSlug), {
        slug: cleanSlug,
        title: cleanTitle.length >= 2 ? cleanTitle : 'Untitled Project',
        category: validCategory,
        shortDescription: (project.shortDescription || '').trim().slice(0, 500),
        role: (project.role || '').trim().slice(0, 160),
        period: (project.period || '').trim().slice(0, 80),
        status: project.visibilityStatus === 'hidden' ? 'hidden' : 'published',
        statusNote: ((project.statusNote || '').trim() || 'Published').slice(0, 120),
        featured: Boolean(project.featured),
        visualTone: validVisualTone,
        visualCaption: (project.visual?.caption || '').trim().slice(0, 300),
        visualLabel: (project.visual?.aspectLabel || '').trim().slice(0, 80),
        visualIsPlaceholder: Boolean(project.visual?.isPlaceholder),
        imageUrl: (project.imageUrl || '').trim().slice(0, 1000),
        visualAlt: (project.visualAlt || '').trim().slice(0, 220),
        galleryImages: (project.galleryImages || [])
          .map((u) => String(u || '').trim().slice(0, 1000))
          .filter(Boolean)
          .slice(0, 2),
        galleryMeta: (project.galleryMeta || [])
          .slice(0, 2)
          .map((m) => ({
            alt: (m?.alt || '').trim().slice(0, 220),
            caption: (m?.caption || '').trim().slice(0, 300),
          })),
        overview: (project.overview || '').trim().slice(0, 2500),
        problem: (project.problem || '').trim().slice(0, 2500),
        myRole: (project.myRole || []).map((r) => String(r || '').trim()).filter(Boolean).slice(0, 20),
        implementationSummary: (project.implementation?.summary || '').trim().slice(0, 2500),
        stack: (project.implementation?.stack || [])
          .map((s) => String(s || '').trim())
          .filter(Boolean)
          .slice(0, 25),
        decisions: (project.implementation?.decisions || [])
          .map((d) => String(d || '').trim())
          .filter(Boolean)
          .slice(0, 20),
        challenges: (project.implementation?.challenges || '').trim().slice(0, 2000),
        outcomeSummary: (project.outcome?.summary || '').trim().slice(0, 2500),
        deliverables: (project.outcome?.deliverables || [])
          .map((d) => String(d || '').trim())
          .filter(Boolean)
          .slice(0, 20),
        verifiedMetricsNote: (project.outcome?.verifiedMetricsNote || '').trim().slice(0, 600),
        learning: (project.learning || '').trim().slice(0, 2500),
        liveUrl: (project.liveUrl || '').trim().slice(0, 500),
        githubUrl: (project.githubUrl || '').trim().slice(0, 500),
        demoVideoUrl: (project.demoVideoUrl || '').trim().slice(0, 500),
        demoVideoSecondaryUrl: (project.demoVideoSecondaryUrl || '').trim().slice(0, 500),
        achievementLabel: (project.achievementLabel || '').trim().slice(0, 120),
        achievementUrl: (project.achievementUrl || '').trim().slice(0, 500),
        achievementImageUrl: (project.achievementImageUrl || '').trim().slice(0, 1000),
        documents: (project.documents || [])
          .map((docItem) => {
            const validType: ProjectDocumentType =
              docItem.type === 'Presentation' ||
              docItem.type === 'Report' ||
              docItem.type === 'Documentation' ||
              docItem.type === 'Design'
                ? docItem.type
                : 'Presentation';
            return {
              title: (docItem.title || '').trim().slice(0, 140),
              caption: (docItem.caption || '').trim().slice(0, 300),
              type: validType,
              url: (docItem.url || '').trim().slice(0, 500),
            };
          })
          .filter((docItem) => docItem.title.length >= 1 && docItem.url.length >= 1)
          .slice(0, 4),
        ctaLabel: (project.ctaLabel || '').trim().slice(0, 100),
        ctaUrl: (project.ctaUrl || '').trim().slice(0, 400),
        relatedJournalSlugs: (project.relatedJournalSlugs || [])
          .map((s) => String(s || '').trim())
          .filter(Boolean)
          .slice(0, 10),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `projects/${cleanSlug}`);
    }
  }, []);

  const deleteProject = useCallback(async (slug: string) => {
    try {
      await deleteDoc(doc(db, 'projects', slug));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `projects/${slug}`);
    }
  }, []);

  const upsertJournalEntry = useCallback(async (entry: LiveJournalEntry) => {
    const cleanSlug = entry.slug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    try {
      await setDoc(doc(db, 'journal', cleanSlug), {
        slug: cleanSlug,
        title: entry.title.trim().slice(0, 200),
        formatGroup: entry.formatGroup,
        subtype: entry.subtype,
        date: entry.date.trim().slice(0, 80),
        readTimeOrMedium: entry.readTimeOrMedium.trim().slice(0, 120),
        excerpt: entry.excerpt.trim().slice(0, 600),
        body: entry.body.slice(0, 50),
        tags: entry.tags.slice(0, 10),
        featured: Boolean(entry.featured),
        featuredOnHome: Boolean(entry.featuredOnHome),
        status: entry.visibilityStatus,
        editorialBadge: entry.status,
        relatedProjectSlug: (entry.relatedProjectSlug || '').trim().slice(0, 128),
        imageUrl: (entry.imageUrl || '').trim().slice(0, 1000),
        galleryImages: (entry.galleryImages || [])
          .map((u) => u.trim().slice(0, 1000))
          .filter(Boolean)
          .slice(0, 2),
        visualCaption: (entry.visual?.caption || '').trim().slice(0, 300),
        visualTone: entry.visual?.tone || (entry.subtype === 'Mountain Hike' ? 'forest' : 'sage'),
        hikeLocation: (entry.hikeLocation || '').trim().slice(0, 140),
        hikeElevation: (entry.hikeElevation || '').trim().slice(0, 60),
        hikeDifficulty: (entry.hikeDifficulty || '').trim().slice(0, 60),
        socialMemoriesUrl: (entry.socialMemoriesUrl || '').trim().slice(0, 400),
        socialMemoriesLabel: (entry.socialMemoriesLabel || '').trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `journal/${cleanSlug}`);
    }
  }, []);

  const deleteJournalEntry = useCallback(async (slug: string) => {
    try {
      await deleteDoc(doc(db, 'journal', slug));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `journal/${slug}`);
    }
  }, []);

  const upsertMilestone = useCallback(async (milestone: LiveMilestone) => {
    const cleanId = milestone.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 128);
    try {
      await setDoc(doc(db, 'milestones', cleanId), {
        id: cleanId,
        period: milestone.period.trim().slice(0, 80),
        title: milestone.title.trim().slice(0, 180),
        category: milestone.category.trim().slice(0, 80),
        description: milestone.description.trim().slice(0, 600),
        relatedSlug: (milestone.relatedSlug || '').trim().slice(0, 128),
        relatedType: milestone.relatedType || 'none',
        status: milestone.status,
        visibility: milestone.visibility,
        featuredOnHome: Boolean(milestone.featuredOnHome),
        sortOrder: Number(milestone.sortOrder) || 10,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `milestones/${cleanId}`);
    }
  }, []);

  const deleteMilestone = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'milestones', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `milestones/${id}`);
    }
  }, []);

  const upsertExternalMedia = useCallback(async (media: LiveExternalMedia) => {
    const cleanId = media.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 128);
    try {
      await setDoc(doc(db, 'externalMedia', cleanId), {
        id: cleanId,
        platform: media.platform,
        title: media.title.trim().slice(0, 180),
        description: media.description.trim().slice(0, 500),
        date: media.date.trim().slice(0, 80),
        platformUrl: media.platformUrl.trim().slice(0, 400),
        youtubeEmbedId: (media.youtubeEmbedId || '').trim().slice(0, 64),
        isPlaceholder: Boolean(media.isPlaceholder),
        visibility: media.visibility,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `externalMedia/${cleanId}`);
    }
  }, []);

  const deleteExternalMedia = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'externalMedia', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `externalMedia/${id}`);
    }
  }, []);

  const upsertHikingEntry = useCallback(async (entry: LiveHikingEntry) => {
    const cleanSlug = entry.slug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    try {
      await setDoc(doc(db, 'hiking', cleanSlug), {
        slug: cleanSlug,
        mountainName: entry.mountainName.trim().slice(0, 160),
        title: entry.title.trim().slice(0, 200),
        region: entry.region.trim().slice(0, 140),
        elevation: (entry.elevation || '').trim().slice(0, 60),
        distance: (entry.distance || '').trim().slice(0, 60),
        duration: (entry.duration || '').trim().slice(0, 60),
        difficulty: entry.difficulty,
        dateHiked: entry.dateHiked.trim().slice(0, 80),
        achievementStatus: entry.achievementStatus,
        experienceSummary: entry.experienceSummary.trim().slice(0, 600),
        blogBody: entry.blogBody.map((p) => p.trim()).filter(Boolean).slice(0, 50),
        highlights: entry.highlights.map((h) => h.trim()).filter(Boolean).slice(0, 15),
        imageUrl: (entry.imageUrl || '').trim().slice(0, 1000),
        galleryImages: (entry.galleryImages || [])
          .map((u) => u.trim().slice(0, 1000))
          .filter(Boolean)
          .slice(0, 2),
        photoCaption: (entry.photoCaption || '').trim().slice(0, 300),
        socialMemoriesUrl: (entry.socialMemoriesUrl || '').trim().slice(0, 400),
        socialMemoriesLabel: (entry.socialMemoriesLabel || '').trim().slice(0, 120),
        featured: Boolean(entry.featured),
        status: entry.visibilityStatus,
        editorialBadge: entry.editorialBadge,
        sortOrder: Number(entry.sortOrder) || 10,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `hiking/${cleanSlug}`);
    }
  }, []);

  const deleteHikingEntry = useCallback(async (slug: string) => {
    try {
      await deleteDoc(doc(db, 'hiking', slug));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `hiking/${slug}`);
    }
  }, []);

  const upsertBook = useCallback(async (book: LiveBookEntry) => {
    const cleanId = book.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    try {
      await setDoc(doc(db, 'books', cleanId), {
        id: cleanId,
        title: book.title.trim().slice(0, 200),
        author: book.author.trim().slice(0, 160),
        readingStatus: book.readingStatus === 'finished' ? 'finished' : 'reading',
        reflections: book.reflections.trim().slice(0, 2500),
        dateLabel: (book.dateLabel || '').trim().slice(0, 80),
        coverImageUrl: (book.coverImageUrl || '').trim().slice(0, 1000),
        visibility: book.visibility === 'hidden' ? 'hidden' : 'public',
        sortOrder: Number(book.sortOrder) || 10,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `books/${cleanId}`);
    }
  }, []);

  const deleteBook = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'books', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `books/${id}`);
    }
  }, []);

  const submitContactToFirestore = useCallback(
    async (payload: { name: string; email: string; enquiryType: string; message: string }) => {
      try {
        await addDoc(collection(db, 'contactMessages'), {
          name: payload.name.trim().slice(0, 120),
          email: payload.email.trim().slice(0, 200),
          enquiryType: payload.enquiryType,
          message: payload.message.trim().slice(0, 4000),
          status: 'new',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'contactMessages');
      }
    },
    []
  );

  const updateContactStatus = useCallback(
    async (id: string, status: 'new' | 'read' | 'replied' | 'archived') => {
      try {
        await updateDoc(doc(db, 'contactMessages', id), { status });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${id}`);
      }
    },
    []
  );

  const deleteContactMessage = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'contactMessages', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `contactMessages/${id}`);
    }
  }, []);

  const seedDefaultsToFirestore = useCallback(async () => {
    try {
      const batch = writeBatch(db);
      const defaults = buildDefaultSiteSettings();
      if (!hasFirestoreSettings) {
        batch.set(doc(db, 'siteSettings', 'main'), {
          ...defaults,
          updatedAt: serverTimestamp(),
        });
      }
      if (firestoreProjectCount === 0) {
        for (const project of buildDefaultProjects()) {
          batch.set(doc(db, 'projects', project.slug), {
            slug: project.slug,
            title: project.title,
            category: project.category,
            shortDescription: project.shortDescription,
            role: project.role,
            period: project.period,
            status: 'published',
            statusNote: project.statusNote,
            featured: project.featured,
            visualTone: project.visual.tone,
            visualCaption: project.visual.caption,
            visualLabel: project.visual.aspectLabel,
            visualIsPlaceholder: project.visual.isPlaceholder,
            imageUrl: '',
            overview: project.overview,
            problem: project.problem,
            myRole: project.myRole,
            implementationSummary: project.implementation.summary,
            stack: project.implementation.stack,
            decisions: project.implementation.decisions,
            challenges: project.implementation.challenges,
            outcomeSummary: project.outcome.summary,
            deliverables: project.outcome.deliverables,
            verifiedMetricsNote: project.outcome.verifiedMetricsNote,
            learning: project.learning,
            liveUrl: project.liveUrl || '',
            githubUrl: project.githubUrl || '',
            relatedJournalSlugs: project.relatedJournalSlugs,
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (firestoreJournalCount === 0) {
        for (const entry of buildDefaultJournal()) {
          batch.set(doc(db, 'journal', entry.slug), {
            slug: entry.slug,
            title: entry.title,
            formatGroup: entry.formatGroup,
            subtype: entry.subtype,
            date: entry.date,
            readTimeOrMedium: entry.readTimeOrMedium,
            excerpt: entry.excerpt,
            body: entry.body,
            tags: entry.tags,
            featured: entry.featured,
            featuredOnHome: entry.featuredOnHome,
            status: 'published',
            editorialBadge: entry.status,
            relatedProjectSlug: entry.relatedProjectSlug || '',
            imageUrl: '',
            visualCaption: entry.visual?.caption || '',
            visualTone: entry.visual?.tone || 'sage',
            hikeLocation: entry.hikeLocation || '',
            hikeElevation: entry.hikeElevation || '',
            hikeDifficulty: entry.hikeDifficulty || '',
            socialMemoriesUrl: entry.socialMemoriesUrl || '',
            socialMemoriesLabel: entry.socialMemoriesLabel || '',
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (firestoreMilestoneCount === 0) {
        for (const milestone of buildDefaultMilestones()) {
          batch.set(doc(db, 'milestones', milestone.id), {
            id: milestone.id,
            period: milestone.period,
            title: milestone.title,
            category: milestone.category,
            description: milestone.description,
            relatedSlug: milestone.relatedSlug || '',
            relatedType: milestone.relatedType || 'none',
            status: milestone.status,
            visibility: milestone.visibility,
            featuredOnHome: milestone.featuredOnHome,
            sortOrder: milestone.sortOrder,
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (firestoreMediaCount === 0) {
        for (const media of buildDefaultExternalMedia()) {
          batch.set(doc(db, 'externalMedia', media.id), {
            id: media.id,
            platform: media.platform,
            title: media.title,
            description: media.description,
            date: media.date,
            platformUrl: media.platformUrl,
            youtubeEmbedId: media.youtubeEmbedId || '',
            isPlaceholder: media.isPlaceholder,
            visibility: media.visibility,
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (firestoreHikingCount === 0) {
        for (const hike of buildDefaultHiking()) {
          batch.set(doc(db, 'hiking', hike.slug), {
            slug: hike.slug,
            mountainName: hike.mountainName,
            title: hike.title,
            region: hike.region,
            elevation: hike.elevation,
            distance: hike.distance,
            duration: hike.duration,
            difficulty: hike.difficulty,
            dateHiked: hike.dateHiked,
            achievementStatus: hike.achievementStatus,
            experienceSummary: hike.experienceSummary,
            blogBody: hike.blogBody,
            highlights: hike.highlights,
            imageUrl: '',
            photoCaption: hike.photoCaption,
            socialMemoriesUrl: hike.socialMemoriesUrl || '',
            socialMemoriesLabel: hike.socialMemoriesLabel || '',
            featured: hike.featured,
            status: 'published',
            editorialBadge: hike.editorialBadge,
            sortOrder: hike.sortOrder,
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (firestoreBookCount === 0) {
        for (const book of buildDefaultBooks()) {
          batch.set(doc(db, 'books', book.id), {
            id: book.id,
            title: book.title,
            author: book.author,
            readingStatus: book.readingStatus,
            reflections: book.reflections,
            dateLabel: book.dateLabel || '',
            coverImageUrl: book.coverImageUrl || '',
            visibility: book.visibility,
            sortOrder: book.sortOrder,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedDefaultsBatch');
    }
  }, [
    hasFirestoreSettings,
    firestoreProjectCount,
    firestoreJournalCount,
    firestoreMilestoneCount,
    firestoreMediaCount,
    firestoreHikingCount,
    firestoreBookCount,
  ]);

  const contextValue = useMemo<SiteDataContextValue>(
    () => ({
      authReady,
      user,
      isAdmin,
      signInWithGoogle,
      signOutUser,
      getIdToken,
      siteSettings,
      projects,
      journalEntries,
      milestones,
      externalMedia,
      hikingEntries,
      books,
      contactMessages,
      hasFirestoreSettings,
      firestoreProjectCount,
      firestoreJournalCount,
      firestoreMilestoneCount,
      firestoreMediaCount,
      firestoreHikingCount,
      firestoreBookCount,
      seedDefaultsToFirestore,
      saveSiteSettings,
      upsertProject,
      deleteProject,
      upsertJournalEntry,
      deleteJournalEntry,
      upsertMilestone,
      deleteMilestone,
      upsertExternalMedia,
      deleteExternalMedia,
      upsertHikingEntry,
      deleteHikingEntry,
      upsertBook,
      deleteBook,
      submitContactToFirestore,
      updateContactStatus,
      deleteContactMessage,
    }),
    [
      authReady,
      user,
      isAdmin,
      signInWithGoogle,
      signOutUser,
      getIdToken,
      siteSettings,
      projects,
      journalEntries,
      milestones,
      externalMedia,
      hikingEntries,
      books,
      contactMessages,
      hasFirestoreSettings,
      firestoreProjectCount,
      firestoreJournalCount,
      firestoreMilestoneCount,
      firestoreMediaCount,
      firestoreHikingCount,
      firestoreBookCount,
      seedDefaultsToFirestore,
      saveSiteSettings,
      upsertProject,
      deleteProject,
      upsertJournalEntry,
      deleteJournalEntry,
      upsertMilestone,
      deleteMilestone,
      upsertExternalMedia,
      deleteExternalMedia,
      upsertHikingEntry,
      deleteHikingEntry,
      upsertBook,
      deleteBook,
      submitContactToFirestore,
      updateContactStatus,
      deleteContactMessage,
    ]
  );

  return <SiteDataContext.Provider value={contextValue}>{children}</SiteDataContext.Provider>;
}
