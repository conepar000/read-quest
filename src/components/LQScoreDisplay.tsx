import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { getRank, getNextRank, getProgressToNextRank } from "@/lib/lq-engine";
import { Progress } from "@/components/ui/progress";

interface LQScoreDisplayProps {
  score: number;
  animate?: boolean;
}

export default function LQScoreDisplay({ score, animate = true }: LQScoreDisplayProps) {
  const [displayed, setDisplayed] = useState(animate ? 0 : score);
  const frameRef = useRef<number>();

  useEffect(() => {
    if (!animate) {
      setDisplayed(score);
      return;
    }

    const start = displayed;
    const diff = score - start;
    if (diff === 0) return;

    const duration = 1200;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(start + diff * eased));
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [score]);

  const rank = getRank(score);
  const nextRank = getNextRank(score);
  const progress = getProgressToNextRank(score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-card p-8 shadow-depth"
    >
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">
        Literacy Quotient
      </p>
      <div className="flex items-end gap-3 mb-4">
        <span className="font-mono text-6xl font-black tracking-tighter tabular-nums text-gradient leading-none">
          {displayed}
        </span>
        <span
          className="mb-1 rounded-md px-3 py-1 text-xs font-semibold flex items-center gap-1.5"
          style={{ backgroundColor: rank.color + '22', color: rank.color }}
        >
          <span className="text-base">{rank.emoji}</span>
          {rank.title}
        </span>
      </div>

      {nextRank && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span>{rank.emoji}</span> {rank.title}
            </span>
            <span className="flex items-center gap-1">
              {nextRank.emoji} {nextRank.title} — {nextRank.minLQ} LQ
            </span>
          </div>
          <Progress value={progress} className="h-2 bg-secondary" />
        </div>
      )}
    </motion.div>
  );
}
