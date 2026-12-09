import { isGuestMode } from "./guest-mode";

export interface ReadingEntry {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookDifficulty: number;
  bookGenre: string;
  bookCoverUrl?: string;
  lqGained: number;
  completedAt: string;
}

export interface QueueEntry {
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookCoverUrl?: string;
  addedAt: string;
}

export interface OnboardingData {
  ageRange: string;
  booksLastYear: string;
  motivation: string[];
  genres: string[];
  completedAt: string;
}

export interface UserProfile {
  displayName: string;
  lqScore: number;
  readingHistory: ReadingEntry[];
  readingQueue: QueueEntry[];
  wishlist?: string[];
  onboarding?: OnboardingData;
  createdAt: string;
}

const PROFILE_KEY = 'lexis_profile';
const GUEST_PROFILE_KEY = 'bookquest_guest_profile';

function profileKey(): string {
  return isGuestMode() ? GUEST_PROFILE_KEY : PROFILE_KEY;
}

function getDefaultProfile(): UserProfile {
  return {
    displayName: 'Reader',
    lqScore: 100,
    readingHistory: [],
    readingQueue: [],
    createdAt: new Date().toISOString(),
  };
}

export function getProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(profileKey());
    if (raw) {
      const profile = JSON.parse(raw);
      if (!profile.readingQueue) profile.readingQueue = [];
      return profile;
    }
  } catch {}
  const profile = getDefaultProfile();
  saveProfile(profile);
  return profile;
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(profileKey(), JSON.stringify(profile));
}

export function toggleGuestWishlist(bookId: string): boolean {
  const profile = getProfile();
  const wishlist = profile.wishlist ?? [];
  const added = !wishlist.includes(bookId);
  profile.wishlist = added ? [...wishlist, bookId] : wishlist.filter(id => id !== bookId);
  saveProfile(profile);
  return added;
}

export function addReadingEntry(entry: ReadingEntry): UserProfile {
  const profile = getProfile();
  profile.readingHistory.unshift(entry);
  profile.lqScore += entry.lqGained;
  profile.readingQueue = profile.readingQueue.filter(q => q.bookId !== entry.bookId);
  saveProfile(profile);
  return profile;
}

export function removeReadingEntry(bookId: string, completedAt: string): UserProfile {
  const profile = getProfile();
  const entry = profile.readingHistory.find(e => e.bookId === bookId && e.completedAt === completedAt);
  if (entry) {
    profile.lqScore = Math.max(0, profile.lqScore - entry.lqGained);
    profile.readingHistory = profile.readingHistory.filter(e => !(e.bookId === bookId && e.completedAt === completedAt));
    saveProfile(profile);
  }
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

export function addToQueue(entry: QueueEntry): UserProfile {
  const profile = getProfile();
  if (!profile.readingQueue.some(q => q.bookId === entry.bookId)) {
    profile.readingQueue.push(entry);
    saveProfile(profile);
  }
  return profile;
}

export function removeFromQueue(bookId: string): UserProfile {
  const profile = getProfile();
  profile.readingQueue = profile.readingQueue.filter(q => q.bookId !== bookId);
  saveProfile(profile);
  return profile;
}

export function isInQueue(bookId: string): boolean {
  const profile = getProfile();
  return profile.readingQueue.some(q => q.bookId === bookId);
}

export function isOnboardingComplete(): boolean {
  const profile = getProfile();
  return !!profile.onboarding;
}

export function saveOnboarding(data: OnboardingData): UserProfile {
  const profile = getProfile();
  profile.onboarding = data;
  saveProfile(profile);
  return profile;
}
