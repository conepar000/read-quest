import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";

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

export default function DifficultyBreakdown({
  lexicalDensity,
  syntacticComplexity,
  abstractness,
  difficultyScore,
}: DifficultyBreakdownProps) {
  const values = { lexical: lexicalDensity, syntactic: syntacticComplexity, abstract: abstractness };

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
        <span className="font-mono text-2xl font-black text-gradient">{difficultyScore}/10</span>
      </div>

      <div className="space-y-5">
        {metrics.map(({ key, label, description }, i) => (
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
                {values[key]}%
              </span>
            </div>
            <Progress value={values[key]} className="h-2 bg-secondary" />
            <p className="text-xs text-muted-foreground/70">{description}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
