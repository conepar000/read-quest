import { motion } from "framer-motion";
import { getDifficultyColor, getDifficultyLabel } from "@/lib/lq-engine";

interface DifficultyBreakdownProps {
  lexicalDensity: number;
  syntacticComplexity: number;
  abstractness: number;
  difficultyScore: number;
}

const metrics = [
  {
    key: "lexical" as const,
    label: "Lexical Density",
    description: "Ratio of unique, complex vocabulary to total word count",
  },
  {
    key: "syntactic" as const,
    label: "Syntactic Complexity",
    description: "Sentence structure depth, subordination, and clause embedding",
  },
  {
    key: "abstract" as const,
    label: "Abstractness",
    description: "Degree of conceptual and philosophical content vs. concrete narrative",
  },
];

function getBarColor(value: number): string {
  if (value <= 25) return 'hsl(var(--difficulty-easy))';
  if (value <= 50) return 'hsl(var(--difficulty-medium))';
  if (value <= 75) return 'hsl(var(--difficulty-hard))';
  return 'hsl(var(--difficulty-extreme))';
}

export default function DifficultyBreakdown({
  lexicalDensity,
  syntacticComplexity,
  abstractness,
  difficultyScore,
}: DifficultyBreakdownProps) {
  const values = { lexical: lexicalDensity, syntactic: syntacticComplexity, abstract: abstractness };
  const diffColor = getDifficultyColor(difficultyScore);
  const diffLabel = getDifficultyLabel(difficultyScore);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="rounded-2xl bg-card p-6 shadow-depth space-y-6"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          The Calculation
        </h3>
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ backgroundColor: diffColor + '22', color: diffColor }}
          >
            {diffLabel}
          </span>
          <span className="font-mono text-2xl font-black" style={{ color: diffColor }}>
            {difficultyScore}/10
          </span>
        </div>
      </div>

      <div className="space-y-5">
        {metrics.map(({ key, label, description }, i) => {
          const val = values[key];
          const barColor = getBarColor(val);
          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">{label}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {val}%
                </span>
              </div>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: barColor }}
                  initial={{ width: 0 }}
                  animate={{ width: `${val}%` }}
                  transition={{ delay: 0.4 + i * 0.1, duration: 0.6, ease: "easeOut" }}
                />
              </div>
              <p className="text-xs text-muted-foreground/70">{description}</p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
