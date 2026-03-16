// ELO-style Literacy Quotient engine

export interface RankInfo {
  title: string;
  minLQ: number;
  color: string;
  emoji: string;
}

export const RANKS: RankInfo[] = [
  { title: 'Casual Reader', minLQ: 0, color: 'hsl(210 15% 55%)', emoji: '📖' },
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

  if (bookDifficulty >= 7) {
    gain *= 1 + (bookDifficulty - 7) * 0.4;
  }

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
