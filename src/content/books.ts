export type BookReadingStatus = 'reading' | 'finished';

export interface BookEntry {
  id: string;
  title: string;
  author: string;
  readingStatus: BookReadingStatus;
  reflections: string;
  dateLabel?: string;
  coverImageUrl?: string;
  sortOrder: number;
}

export const DEFAULT_BOOK_ENTRIES: BookEntry[] = [
  {
    id: 'reading-shelf-starter',
    title: 'Your Current Book (Edit in Admin)',
    author: 'Author Name',
    readingStatus: 'reading',
    dateLabel: 'Reading Shelf Template',
    reflections:
      'A quiet corner inside the Journal for books I am currently reading or have finished—capturing honest personal reflections, ideas worth revisiting, and lessons that stay with me.',
    coverImageUrl: '',
    sortOrder: 10,
  },
];
