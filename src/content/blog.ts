export type BlogSectionHeadingLevel = 'h2' | 'h3';

export interface BlogSection {
  id: string;
  headingLevel: BlogSectionHeadingLevel;
  heading: string;
  body: string;
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
}

export interface BlogReferenceLink {
  title: string;
  url: string;
  note?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImageCaption?: string;
  author: string;
  authorBio?: string;
  publishedDate: string;
  updatedDate: string;
  category: string;
  tags: string[];
  introduction: string;
  sections: BlogSection[];
  conclusionHeading: string;
  conclusion: string;
  relatedSlugs: string[];
  references: BlogReferenceLink[];
  featured: boolean;
  status: 'published' | 'draft';
  readingTimeMinutes?: number;
}

export const STARTER_BLOG_CATEGORIES: string[] = [
  'Engineering & Web',
  'Product & Design',
  'Personal Growth',
  'Community & Impact',
  'Mountains & Travel',
];

export const STARTER_BLOG_TAGS: string[] = [
  'React',
  'TypeScript',
  'SEO',
  'Web Performance',
  'Product Design',
  'Community',
  'Learning',
  'Architecture',
];

export function slugifyBlogText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
}

export function estimateBlogWordCount(post: Pick<BlogPost, 'title' | 'introduction' | 'sections' | 'conclusion'>): number {
  const parts: string[] = [
    post.title || '',
    post.introduction || '',
    post.conclusion || '',
    ...(post.sections || []).flatMap((s) => [s.heading || '', s.body || '']),
  ];
  const joined = parts.join(' ').trim();
  if (!joined) return 0;
  return joined.split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTimeMinutes(post: Pick<BlogPost, 'title' | 'introduction' | 'sections' | 'conclusion'>): number {
  const words = estimateBlogWordCount(post);
  return Math.max(1, Math.round(words / 210));
}

export function formatBlogDate(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const DEFAULT_BLOG_POSTS: BlogPost[] = [
  {
    slug: 'building-an-seo-ready-personal-blog-architecture',
    title: 'How to Structure a Fast, SEO-Ready Personal Blog From Scratch',
    seoTitle: 'How to Structure a Fast, SEO-Ready Personal Blog',
    metaDescription:
      'A practical guide to building a fast personal blog with clean H1-H3 structure, BlogPosting JSON-LD schema, automatic XML sitemaps, and thoughtful taxonomy.',
    focusKeyword: 'SEO-ready personal blog',
    secondaryKeywords: ['BlogPosting JSON-LD', 'automatic XML sitemap', 'on-page SEO'],
    featuredImageUrl: '',
    featuredImageAlt:
      'Editorial workspace diagram showing structured blog headings, sitemap generation, and schema markup',
    featuredImageCaption:
      'Good technical SEO starts with clear writing structure and clean HTML semantics.',
    author: 'Manish Kumar Kashyap',
    authorBio:
      'Builder, writer, and lifelong learner sharing practical lessons across web engineering, products, community work, and mountain trails.',
    publishedDate: '2026-12-01',
    updatedDate: '2026-12-06',
    category: 'Engineering & Web',
    tags: ['SEO', 'Web Performance', 'Architecture', 'React'],
    introduction:
      'Most personal websites start as a static portfolio, and writing gets bolted on as an afterthought. When you treat your blog as a first-class editorial publication—with intentional heading hierarchy, automatic sitemaps, structured data, and disciplined categories—your essays become far easier for both readers and search engines to discover.',
    sections: [
      {
        id: 'clear-heading-hierarchy',
        headingLevel: 'h2',
        heading: 'Start With One Clear H1 and Scannable H2/H3 Sections',
        body: 'Every article should open with a single, descriptive H1 heading that matches the reader’s intent. From there, organize major ideas under H2 headings and supporting details or examples under H3 headings.\n\nA clear heading hierarchy automatically unlocks two big benefits: readers can jump directly to the section they care about via a Table of Contents, and search engines can parse the exact outline of your argument.',
      },
      {
        id: 'writing-strong-meta-fields',
        headingLevel: 'h3',
        heading: 'Crafting Title Tags and Meta Descriptions That Earn Clicks',
        body: 'Keep your SEO title concise—around 50 to 60 characters—so search results never cut off the core topic. Pair it with a 120 to 160 character meta description written for humans first, naturally weaving in your focus keyword without stuffing.',
      },
      {
        id: 'structured-data-and-sitemaps',
        headingLevel: 'h2',
        heading: 'Automate Your XML Sitemap and BlogPosting Structured Data',
        body: 'Manually editing a sitemap every time you publish or remove an article is a recipe for stale URLs. Instead, generate sitemap.xml dynamically from your published database records so every publish, update, or deletion stays synchronized automatically.\n\nAlongside the sitemap, embed Schema.org BlogPosting JSON-LD on every article page. Populating headline, author, published and updated dates, images, and keywords from your CMS helps search engines display accurate rich context.',
      },
      {
        id: 'taxonomy-and-internal-links',
        headingLevel: 'h2',
        heading: 'Keep Categories Disciplined and Link Related Articles',
        body: 'Choose one primary category per article and reuse a small set of consistent tags across your publication. As your archive grows, internal links between related articles help readers go deeper into a topic while signaling topical depth across your site.',
      },
    ],
    conclusionHeading: 'Key Takeaways & Conclusion',
    conclusion:
      'Building an SEO-ready personal blog is less about chasing algorithm tricks and more about consistency: clear writing structure, descriptive image alt text, automatic sitemaps, honest structured data, and helpful links to related essays and trusted references. Get those fundamentals right once in your CMS, and every future article benefits automatically.',
    relatedSlugs: ['designing-calm-digital-products-for-real-people'],
    references: [
      {
        title: 'Google Search Central — Article (BlogPosting) Structured Data',
        url: 'https://developers.google.com/search/docs/appearance/structured-data/article',
        note: 'Official Google guidance on Article and BlogPosting JSON-LD properties.',
      },
      {
        title: 'Sitemaps XML Protocol Specification',
        url: 'https://www.sitemaps.org/protocol.html',
        note: 'Standard XML format for dynamic sitemap.xml endpoints and lastmod timestamps.',
      },
    ],
    featured: true,
    status: 'published',
  },
  {
    slug: 'designing-calm-digital-products-for-real-people',
    title: 'Designing Calm Digital Products People Actually Trust',
    seoTitle: 'Designing Calm Digital Products People Actually Trust',
    metaDescription:
      'Practical principles for building clear, accessible web products and community directories without visual clutter, dark patterns, or unnecessary friction.',
    focusKeyword: 'calm digital products',
    secondaryKeywords: ['product design', 'accessible web design', 'user trust'],
    featuredImageUrl: '',
    featuredImageAlt:
      'Minimal editorial layout balancing generous whitespace, readable typography, and clear visual hierarchy',
    featuredImageCaption:
      'Clarity and restraint earn more long-term trust than noisy interfaces.',
    author: 'Manish Kumar Kashyap',
    authorBio:
      'Builder, writer, and lifelong learner sharing practical lessons across web engineering, products, community work, and mountain trails.',
    publishedDate: '2026-11-24',
    updatedDate: '2026-12-02',
    category: 'Product & Design',
    tags: ['Product Design', 'Community', 'Learning'],
    introduction:
      'Whether you are building a public safety directory, a personal tool, or a consumer web app, most users arrive with a clear goal and limited patience. Calm digital products respect their attention by removing decorative noise and making the right action unmistakable.',
    sections: [
      {
        id: 'reduce-cognitive-load',
        headingLevel: 'h2',
        heading: 'Prioritize Legibility Over Decoration',
        body: 'Strong typography, dependable contrast ratios, and generous whitespace do more for usability than any animation. When every screen has one primary focal point, visitors understand where they are within seconds—even on a small mobile screen.',
      },
      {
        id: 'mobile-first-reliability',
        headingLevel: 'h3',
        heading: 'Design for Slow Networks and Real Phones',
        body: 'Many people using community tools or reading long-form articles do so on mid-range phones over uneven mobile data. Compressing images cleanly, avoiding heavy auto-loading embeds, and keeping tap targets comfortable directly improves real-world impact.',
      },
      {
        id: 'honest-feedback-loops',
        headingLevel: 'h2',
        heading: 'Communicate Honestly When Things Load or Fail',
        body: 'Trust is built in the edge cases. Clear empty states, helpful validation messages, and transparent links to verified sources reassure visitors that a real, thoughtful person stands behind the work.',
      },
    ],
    conclusionHeading: 'Conclusion',
    conclusion:
      'Calm software does not feel empty—it feels intentional. By focusing on readable typography, fast mobile performance, and honest communication, you create digital products that people feel comfortable returning to and sharing with others.',
    relatedSlugs: ['building-an-seo-ready-personal-blog-architecture'],
    references: [
      {
        title: 'W3C Web Content Accessibility Guidelines (WCAG) Overview',
        url: 'https://www.w3.org/WAI/standards-guidelines/wcag/',
        note: 'Foundational contrast, keyboard navigation, and alt-text accessibility standards.',
      },
    ],
    featured: false,
    status: 'published',
  },
];
