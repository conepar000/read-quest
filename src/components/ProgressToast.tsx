import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getRank, getNextRank, getProgressToNextRank } from "@/lib/lq-engine";

interface ProgressToastProps {
  show: boolean;
  lqGained: number;
  newScore: number;
  onComplete: () => void;
}

export default function ProgressToast({ show, lqGained, newScore, onComplete }: ProgressToastProps) {
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const rank = getRank(newScore);
  const nextRank = getNextRank(newScore);
  const targetProgress = getProgressToNextRank(newScore);

  useEffect(() => {
    if (!show) return;

    // Animate from old progress to new
    const oldScore = newScore - lqGained;
    const oldProgress = getProgressToNextRank(oldScore);
    setAnimatedProgress(oldProgress);

    const timer = setTimeout(() => {
      setAnimatedProgress(targetProgress);
    }, 300);

    const dismiss = setTimeout(onComplete, 3500);
    return () => {
      clearTimeout(timer);
      clearTimeout(dismiss);
    };
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed bottom-6 right-6 z-40 w-80 rounded-2xl p-5 shadow-glow"
          style={{
            background: 'hsl(230 15% 14%)',
            border: '1px solid hsl(230 12% 22%)',
          }}
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: "spring", damping: 20, stiffness: 300 }}
        >
          <div className="flex items-center gap-3 mb-3">
            <motion.span
              className="text-2xl"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", delay: 0.2 }}
            >
              ⚡
            </motion.span>
            <div>
              <p className="text-sm font-bold text-foreground">Challenge Complete!</p>
              <motion.p
                className="font-mono text-lg font-black text-gradient"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                +{lqGained} LQ
              </motion.p>
            </div>
          </div>

          {nextRank && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span>{rank.emoji}</span> {rank.title}
                </span>
                <span className="flex items-center gap-1">
                  {nextRank.emoji} {nextRank.title}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${rank.color}, hsl(var(--primary)))`,
                    boxShadow: `0 0 10px ${rank.color}66`,
                  }}
                  initial={{ width: `${animatedProgress}%` }}
                  animate={{ width: `${animatedProgress}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                {nextRank.minLQ - newScore} LQ to {nextRank.title}
              </p>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
