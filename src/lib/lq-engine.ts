// ELO-style Literacy Quotient engine

export interface RankInfo {
  title: string;
  minLQ: number;
  color: string;
  emoji: string;
}

export const RANKS: RankInfo[] = [
  { title: 'Noob Reader', minLQ: 0, color: 'hsl(0 0% 50%)', emoji: '🫠' },
  { title: 'Casual Reader', minLQ: 75, color: 'hsl(210 15% 55%)', emoji: '📖' },
  { title: 'Page Turner', minLQ: 200, color: 'hsl(160 70% 45%)', emoji: '📄' },
  { title: 'Bookworm', minLQ: 350, color: 'hsl(45 90% 55%)', emoji: '🐛' },
  { title: 'Analytical Reader', minLQ: 500, color: 'hsl(280 70% 55%)', emoji: '🔬' },
  { title: 'Literary Scholar', minLQ: 700, color: 'hsl(210 100% 60%)', emoji: '🎓' },
  { title: 'Literary Titan', minLQ: 1000, color: 'hsl(0 85% 58%)', emoji: '👑' },
];

export function getRank(lq: number): RankInfo {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (lq >= RANKS[i].minLQ) return RANKS[i];
  }
  return RANKS[0];
}

export function calculateLQGain(currentLQ: number, bookDifficulty: number, pageCount?: number): number {
  const bookLQ = bookDifficulty * 100;
  const K = 64;
  const expected = 1 / (1 + Math.pow(10, (bookLQ - currentLQ) / 300));
  let gain = K * (1 - expected);

  // Exponential reward for hard books (7+)
  if (bookDifficulty >= 7) {
    const exponent = 1 + (bookDifficulty - 7) * 0.6;
    gain *= Math.pow(1.5, exponent);
  }

  // Extra exponential for extreme books (9+)
  if (bookDifficulty >= 9) {
    gain *= 1 + (bookDifficulty - 9) * 2;
  }

  // Length bonus
  if (pageCount && pageCount > 300) {
    const lengthBonus = Math.min(2.0, 1 + (pageCount - 300) / 600);
    gain *= lengthBonus;
  }

  return Math.max(3, Math.round(gain));
}

export function getNextRank(lq: number): RankInfo | null {
  const currentRank = getRank(lq);
  const idx = RANKS.indexOf(currentRank);
  return idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
}

export function getProgressToNextRank(lq: number): number {
  const currentRank = getRank(lq);
  const nextRank = getNextRank(lq);
  if (!nextRank) return 100;
  const range = nextRank.minLQ - currentRank.minLQ;
  const progress = lq - currentRank.minLQ;
  return Math.min(100, Math.round((progress / range) * 100));
}

export function getDifficultyColor(score: number): string {
  if (score <= 3) return 'hsl(var(--difficulty-easy))';
  if (score <= 5.5) return 'hsl(var(--difficulty-medium))';
  if (score <= 7.5) return 'hsl(var(--difficulty-hard))';
  return 'hsl(var(--difficulty-extreme))';
}

export function getDifficultyLabel(score: number): string {
  if (score <= 3) return 'Easy';
  if (score <= 5.5) return 'Moderate';
  if (score <= 7.5) return 'Challenging';
  return 'Extreme';
}

/** Returns the minimum LQ required to read a book of a given difficulty */
export function getRequiredLQ(difficulty: number): number {
  if (difficulty <= 4) return 0;
  if (difficulty <= 6) return 75;
  if (difficulty <= 7.5) return 200;
  if (difficulty <= 8.5) return 350;
  return 500;
}

/** Check if a user can read a book based on their LQ */
export function canReadBook(userLQ: number, bookDifficulty: number): boolean {
  return userLQ >= getRequiredLQ(bookDifficulty);
}
