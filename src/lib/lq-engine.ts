// ELO-style Literacy Quotient engine

export interface RankInfo {
  title: string;
  minLQ: number;
  color: string;
}

export const RANKS: RankInfo[] = [
  { title: 'Casual Reader', minLQ: 0, color: 'hsl(210 15% 55%)' },
  { title: 'Page Turner', minLQ: 200, color: 'hsl(160 60% 45%)' },
  { title: 'Bookworm', minLQ: 350, color: 'hsl(45 80% 55%)' },
  { title: 'Analytical Reader', minLQ: 500, color: 'hsl(280 70% 60%)' },
  { title: 'Literary Scholar', minLQ: 700, color: 'hsl(220 90% 56%)' },
  { title: 'Literary Titan', minLQ: 1000, color: 'hsl(0 80% 60%)' },
];

export function getRank(lq: number): RankInfo {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (lq >= RANKS[i].minLQ) return RANKS[i];
  }
  return RANKS[0];
}

/**
 * ELO-style LQ gain calculation.
 * Reading harder books relative to your level yields more points.
 * Books far below your level yield minimal points.
 */
export function calculateLQGain(currentLQ: number, bookDifficulty: number): number {
  // Normalize difficulty to an "expected" LQ range (1=100, 10=1000)
  const bookLQ = bookDifficulty * 100;
  
  // K-factor (base points available)
  const K = 40;
  
  // Expected score (probability you can handle this book)
  const expected = 1 / (1 + Math.pow(10, (bookLQ - currentLQ) / 400));
  
  // You always "win" by completing the book, so actual = 1
  const gain = Math.round(K * (1 - expected));
  
  // Minimum 1 point for any book
  return Math.max(1, gain);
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
