// ELO-style Literacy Quotient engine

export interface RankInfo {
  title: string;
  minLQ: number;
  color: string;
}

export const RANKS: RankInfo[] = [
  { title: 'Casual Reader', minLQ: 0, color: 'hsl(210 15% 55%)' },
  { title: 'Page Turner', minLQ: 200, color: 'hsl(160 60% 42%)' },
  { title: 'Bookworm', minLQ: 350, color: 'hsl(45 85% 50%)' },
  { title: 'Analytical Reader', minLQ: 500, color: 'hsl(280 70% 55%)' },
  { title: 'Literary Scholar', minLQ: 700, color: 'hsl(220 90% 50%)' },
  { title: 'Literary Titan', minLQ: 1000, color: 'hsl(0 80% 55%)' },
];

export function getRank(lq: number): RankInfo {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (lq >= RANKS[i].minLQ) return RANKS[i];
  }
  return RANKS[0];
}

/**
 * ELO-style LQ gain with much greater reward for hard books.
 * Books like Ulysses (9.7) give massive points. Easy books give minimal.
 * Page count adds a length bonus (longer books = more effort).
 */
export function calculateLQGain(currentLQ: number, bookDifficulty: number, pageCount?: number): number {
  const bookLQ = bookDifficulty * 100;
  
  // Higher K-factor for bigger swings
  const K = 64;
  
  // Expected score
  const expected = 1 / (1 + Math.pow(10, (bookLQ - currentLQ) / 300));
  
  // Base gain
  let gain = K * (1 - expected);
  
  // Difficulty multiplier: exponential boost for hard books (7+ gets a big bonus)
  if (bookDifficulty >= 7) {
    gain *= 1 + (bookDifficulty - 7) * 0.4; // up to 2.2x for difficulty 10
  }
  
  // Length bonus: books over 500 pages get extra credit
  if (pageCount && pageCount > 300) {
    const lengthBonus = Math.min(1.5, 1 + (pageCount - 300) / 1000);
    gain *= lengthBonus;
  }
  
  return Math.max(2, Math.round(gain));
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

/**
 * Get difficulty color based on score
 */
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
