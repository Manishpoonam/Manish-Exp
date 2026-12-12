/**
 * Lightweight Cloudflare Workers runtime & Firestore REST types.
 * Self-contained so `tsc --noEmit` works without adding extra npm dependencies.
 */

export interface AssetsBinding {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
  SITE_BASE_URL?: string;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_DATABASE_ID?: string;
}

export interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface CfHtmlRewriterElement {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): this;
  removeAttribute(name: string): this;
  setInnerContent(content: string, options?: { html?: boolean }): this;
  append(content: string, options?: { html?: boolean }): this;
  prepend(content: string, options?: { html?: boolean }): this;
  before(content: string, options?: { html?: boolean }): this;
  after(content: string, options?: { html?: boolean }): this;
  remove(): this;
}

export interface CfHtmlRewriterElementHandler {
  element?(element: CfHtmlRewriterElement): void | Promise<void>;
}

export interface CfHtmlRewriterInstance {
  on(selector: string, handler: CfHtmlRewriterElementHandler): this;
  transform(response: Response): Response;
}

export interface CfHtmlRewriterConstructor {
  new (): CfHtmlRewriterInstance;
}

export interface FirestoreValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

export type FirestoreFieldsMap = Record<string, FirestoreValue>;

export interface WorkerBlogSection {
  id: string;
  headingLevel: 'h2' | 'h3';
  heading: string;
  body: string;
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
}

export interface WorkerBlogReference {
  title: string;
  url: string;
  note?: string;
  rel?: 'default' | 'nofollow' | 'sponsored';
  newTab?: boolean;
}

export interface WorkerBlogFaq {
  question: string;
  answer: string;
}

export interface WorkerBlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  cardExcerpt: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  featuredImageCredit: string;
  featuredImageLicense: string;
  author: string;
  authorBio: string;
  publishedDate: string;
  updatedDate: string;
  category: string;
  tags: string[];
  introduction: string;
  keyTakeaways: string[];
  sections: WorkerBlogSection[];
  conclusionHeading: string;
  conclusion: string;
  faqs: WorkerBlogFaq[];
  references: WorkerBlogReference[];
  seriesName: string;
  seriesPart?: number;
  status: string;
  canonicalUrl: string;
  noindex: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  twitterCard: 'summary' | 'summary_large_image';
  documentUpdateTime?: string;
}

export interface WorkerSitemapBlogEntry {
  slug: string;
  title: string;
  description: string;
  category: string;
  author: string;
  publishedDate?: string;
  lastmod?: string;
  imageUrl?: string;
}

export interface WorkerMediaAsset {
  bytes: Uint8Array<ArrayBuffer>;
  contentType: 'image/webp' | 'image/jpeg' | 'image/png';
  etag: string;
}
