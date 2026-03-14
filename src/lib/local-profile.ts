// localStorage-based user profile (swap to Supabase auth later)

export interface ReadingEntry {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookDifficulty: number;
  bookGenre: string;
  lqGained: number;
  completedAt: string;
}

export interface UserProfile {
  displayName: string;
  lqScore: number;
  readingHistory: ReadingEntry[];
  createdAt: string;
}

const PROFILE_KEY = 'lexis_profile';

function getDefaultProfile(): UserProfile {
  return {
    displayName: 'Reader',
    lqScore: 100,
    readingHistory: [],
    createdAt: new Date().toISOString(),
  };
}

export function getProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const profile = getDefaultProfile();
  saveProfile(profile);
  return profile;
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function addReadingEntry(entry: ReadingEntry): UserProfile {
  const profile = getProfile();
  profile.readingHistory.unshift(entry);
  profile.lqScore += entry.lqGained;
  saveProfile(profile);
  return profile;
}

export function hasReadBook(bookId: string): boolean {
  const profile = getProfile();
  return profile.readingHistory.some((e) => e.bookId === bookId);
}

export function getAverageDifficulty(): number {
  const profile = getProfile();
  if (profile.readingHistory.length === 0) return 0;
  const sum = profile.readingHistory.reduce((acc, e) => acc + e.bookDifficulty, 0);
  return Math.round((sum / profile.readingHistory.length) * 10) / 10;
}
