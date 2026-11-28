import mountainTrailPhoto from '../assets/images/mountain_trail_editorial_1795887433217.jpg';
import type { ExternalMediaHighlight, JournalEntry } from './journal';

export const MOUNTAIN_TRAIL_PHOTO = mountainTrailPhoto;

export const MOUNTAIN_HIKING_INTEREST = {
  title: 'Mountains & Hiking',
  detail:
    'Spending time on quiet mountain trails to reset perspective, stay grounded, and capture visual memories along the climb.',
};

export const MOUNTAIN_HIKING_STORY: JournalEntry = {
  slug: 'mountains-and-trail-memories',
  title: 'Why I Keep Returning to Mountain Trails',
  formatGroup: 'Stories & Writing',
  subtype: 'Personal Life Story',
  date: 'November 2026',
  readTimeOrMedium: '3 min read',
  excerpt:
    'Away from screens and deadlines, hiking in the mountains teaches patience, rhythm, and a quieter kind of attention.',
  body: [
    'Building software and products requires constant forward motion—planning, iterating, debugging, and shipping. Hiking in the mountains offers the opposite cadence: one steady step at a time, with no shortcuts and no notifications competing for attention.',
    'What draws me back to mountain trails is not chasing dramatic summit checklists, but the quiet clarity that settles in an hour into a climb. Early morning mist over ridgelines, shifting weather, and simple conversations on the trail strip away unnecessary noise.',
    'This space holds a small curated window into that side of life. More candid trail photographs, short climbs, and everyday outdoor reels live on my Instagram and YouTube—feel free to explore those memories directly via the links below.',
  ],
  tags: ['Mountains', 'Hiking', 'Trail Memories'],
  featured: false,
  featuredOnHome: true,
  status: 'published',
  imageUrl: mountainTrailPhoto,
  visual: {
    kind: 'editorial-frame',
    caption:
      'Early-morning mountain ridge trail study — replace anytime with your own trek photograph from the Admin Panel.',
    isPlaceholder: false,
    tone: 'forest',
  },
};

export const MOUNTAIN_TRAIL_MEDIA_HIGHLIGHT: ExternalMediaHighlight = {
  id: 'ig-mountain-trails',
  platform: 'Instagram',
  title: 'Mountain Hiking & Trail Memories',
  description:
    'Photos, short reels, and quiet viewpoints from mountain hikes and outdoor journeys. Connect your real Instagram profile or highlight reel link in Admin → Social & Footer or Journal & Media.',
  date: 'Ongoing Trail Log',
  platformUrl: 'https://www.instagram.com/',
  isPlaceholder: false,
};
