export type ProjectCategory =
  | 'Digital Projects'
  | 'Products & Ventures'
  | 'Community & Social Impact'
  | 'Experiments & Collaborations';

export type ProjectDocumentType = 'Presentation' | 'Report' | 'Documentation' | 'Design';

export const PROJECT_DOCUMENT_TYPES: ProjectDocumentType[] = [
  'Presentation',
  'Report',
  'Documentation',
  'Design',
];

export interface ProjectDocumentLink {
  title: string;
  caption: string;
  type: ProjectDocumentType;
  url: string;
}

export interface ProjectGalleryMeta {
  alt: string;
  caption: string;
}

export interface ProjectVisualSpec {
  tone: 'forest' | 'terracotta' | 'sage' | 'charcoal';
  caption: string;
  isPlaceholder: boolean;
  aspectLabel: string;
}

export interface ProjectCaseStudy {
  slug: string;
  title: string;
  category: ProjectCategory;
  shortDescription: string;
  role: string;
  period: string;
  status: 'published' | 'draft';
  statusNote: string;
  featured: boolean;
  visual: ProjectVisualSpec;
  visualAlt?: string;
  overview: string;
  problem: string;
  myRole: string[];
  implementation: {
    summary: string;
    stack: string[];
    decisions: string[];
    challenges: string;
  };
  outcome: {
    summary: string;
    deliverables: string[];
    verifiedMetricsNote: string;
  };
  learning: string;
  liveUrl?: string;
  githubUrl?: string;
  demoVideoUrl?: string;
  demoVideoSecondaryUrl?: string;
  achievementLabel?: string;
  achievementUrl?: string;
  achievementImageUrl?: string;
  documents?: ProjectDocumentLink[];
  ctaLabel?: string;
  ctaUrl?: string;
  galleryImages?: string[];
  galleryMeta?: ProjectGalleryMeta[];
  relatedJournalSlugs: string[];
}

export const PROJECT_CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'Digital Projects',
  'Products & Ventures',
  'Community & Social Impact',
  'Experiments & Collaborations',
];

export const PROJECTS: ProjectCaseStudy[] = [
  {
    slug: 'the-manish-experience-v1',
    title: 'The Manish Experience (V1)',
    category: 'Digital Projects',
    shortDescription:
      'A personal brand platform, portfolio, and public digital journal designed with an editorial monograph aesthetic.',
    role: 'Product Design & Full-Stack Implementation',
    period: 'November 2026',
    status: 'published',
    statusNote: 'Active V1 Release',
    featured: true,
    visual: {
      tone: 'forest',
      caption: 'Editorial typography system, warm ivory surfaces, and five-route architecture.',
      isPlaceholder: false,
      aspectLabel: 'Live Web System',
    },
    overview:
      'The Manish Experience is a five-page personal platform built to hold technical projects, product ventures, community contributions, and curated creative reflections side by side without reading like a generic résumé template.',
    problem:
      'Standard developer portfolios reduce a person to a single job title and a grid of identical project cards, while conventional blogs fail to showcase visual sketches, video embeds, and venture case studies cleanly.',
    myRole: [
      'Defined the five-route information architecture (Home, Work, Journal, About, Contact).',
      'Established the Warm Ivory, Deep Charcoal, Forest Green, and Muted Terracotta design system.',
      'Engineered the modular React + TypeScript frontend and honest Express contact delivery layer.',
    ],
    implementation: {
      summary:
        'Built as a responsive single-page application paired with a lightweight Express server for contact validation, spam protection, and dynamic résumé availability detection.',
      stack: ['React 19', 'TypeScript', 'Tailwind CSS v4', 'Express', 'React Router'],
      decisions: [
        'Replaced heavy third-party social scripts with click-to-load preview cards to preserve fast initial rendering.',
        'Used unboxed typographic separators instead of capsule pills so metadata stays calm and editorial.',
        'Implemented an honest backend configuration check on /api/contact so visitors are never shown a false delivery confirmation.',
      ],
      challenges:
        'Balancing personal warmth and sketchbook expression with clean, accessible contrast ratios across warm ivory and sage surfaces.',
    },
    outcome: {
      summary:
        'Delivered a working V1 web application across mobile, tablet, and desktop viewports with keyboard-accessible navigation, lightbox viewing for creative work, and structured case-study templates.',
      deliverables: [
        'Five public routes with semantic landmarks and reduced-motion support',
        'Structured schemas for Projects, Journal entries, and About milestones',
        'Express API endpoints for contact status, spam-checked submission, and résumé PDF checks',
      ],
      verifiedMetricsNote:
        'Live site metrics will be added once production analytics or Search Console data is connected.',
    },
    learning:
      'Treating missing personal assets—like an authentic portrait or PDF résumé—with transparent, intentional framing produces a far more trustworthy site than filling gaps with invented claims.',
    liveUrl: '/',
    relatedJournalSlugs: ['designing-a-quiet-digital-home', 'v1-platform-launch-note'],
  },
  {
    slug: 'ecoware-venture-study',
    title: 'EcoWare',
    category: 'Products & Ventures',
    shortDescription:
      'Sustainable product venture case study candidate — structured and awaiting confirmation of exact role and supporting evidence.',
    role: '[Exact role pending confirmation]',
    period: '[Dates pending confirmation]',
    status: 'draft',
    statusNote: 'Draft · Role & Evidence Pending',
    featured: true,
    visual: {
      tone: 'terracotta',
      caption: 'Media pending — authentic product photography or documentation to be supplied.',
      isPlaceholder: true,
      aspectLabel: 'Draft Visual Slot',
    },
    overview:
      'EcoWare is reserved as a Products & Ventures case study examining sustainable product development, positioning, and practical trade-offs. All project claims remain clearly marked until supporting documentation is confirmed.',
    problem:
      '[Draft slot: Outline the environmental or market gap EcoWare set out to address once verified notes are added.]',
    myRole: [
      '[Pending confirmation: Manish’s specific responsibilities across research, operations, product, or digital presence.]',
    ],
    implementation: {
      summary:
        '[Draft slot: Document the material choices, product workflow, digital storefront, or operational steps actually executed.]',
      stack: ['[Tools & materials pending confirmation]'],
      decisions: [
        '[Key product or business decision pending documentation]',
      ],
      challenges:
        '[Real obstacles encountered and how they were navigated — awaiting verified notes.]',
    },
    outcome: {
      summary:
        'Case study structure is ready for authentic product photography, links, and verified outcomes.',
      deliverables: [
        '[Confirmed deliverable 1 pending]',
        '[Confirmed deliverable 2 pending]',
      ],
      verifiedMetricsNote:
        'No user counts, revenue figures, or impact statistics are published without verified records.',
    },
    learning:
      '[Reflections on product viability, customer feedback, and what would be approached differently next time.]',
    relatedJournalSlugs: [],
  },
  {
    slug: 'community-social-impact-initiative',
    title: 'Community & Social Impact Initiative',
    category: 'Community & Social Impact',
    shortDescription:
      'Dedicated case study slot for verified NGO volunteering, community initiatives, and ground-level social contributions.',
    role: '[Community / Volunteer Role Pending]',
    period: '[Dates pending confirmation]',
    status: 'draft',
    statusNote: 'Draft · Initiative Details Pending',
    featured: true,
    visual: {
      tone: 'sage',
      caption: 'Media pending — verified community initiative photographs to be supplied.',
      isPlaceholder: true,
      aspectLabel: 'Draft Visual Slot',
    },
    overview:
      'Social contribution and community work are core parts of how I spend time outside commercial software. This case study slot is structured to present an authentic community effort with context rather than brief bullet points.',
    problem:
      '[Draft slot: Describe the local or community need addressed by the initiative.]',
    myRole: [
      '[Pending confirmation: Specific coordination, teaching, field support, or technical contribution.]',
    ],
    implementation: {
      summary:
        '[Draft slot: Explain how the effort was organised with community partners or volunteers.]',
      stack: ['Community Coordination', '[Additional tools pending]'],
      decisions: [
        '[Practical decision made to keep the effort accessible and sustainable]',
      ],
      challenges:
        '[Constraints on resources, outreach, or logistics — awaiting verified notes.]',
    },
    outcome: {
      summary:
        'Prepared to display confirmed field photographs, partner credits, and verified community outcomes once supplied.',
      deliverables: [
        '[Confirmed initiative record pending]',
      ],
      verifiedMetricsNote:
        'Organisation names and participation numbers will only be listed once formally confirmed.',
    },
    learning:
      '[Personal takeaway from working closely with people on the ground.]',
    relatedJournalSlugs: ['field-notes-and-quiet-moments'],
  },
];
