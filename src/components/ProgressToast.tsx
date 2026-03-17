import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getRank, getNextRank, getProgressToNextRank } from "@/lib/lq-engine";

const BOOK_EMOJIS = ['📕', '📗', '📘', '📙', '📚', '📖', '📓', '📔'];

function FloatingBook({ delay, index }: { delay: number; index: number }) {
  const emoji = BOOK_EMOJIS[index % BOOK_EMOJIS.length];
  const xDir = (Math.random() - 0.5) * 120;
  const yDir = -(30 + Math.random() * 80);

  return (
    <motion.span
      className="absolute text-lg pointer-events-none"
      style={{ bottom: '50%', left: '50%' }}
      initial={{ opacity: 0, x: 0, y: 0, scale: 0 }}
      animate={{
        opacity: [0, 1, 1, 0],
        x: xDir,
        y: yDir,
        scale: [0, 1.2, 1, 0.5],
        rotate: (Math.random() - 0.5) * 60,
      }}
      transition={{ duration: 1.8, delay, ease: "easeOut" }}
    >
      {emoji}
    </motion.span>
  );
}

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

    const oldScore = newScore - lqGained;
    const oldProgress = getProgressToNextRank(oldScore);
    setAnimatedProgress(oldProgress);

    const timer = setTimeout(() => {
      setAnimatedProgress(targetProgress);
    }, 600);

    const dismiss = setTimeout(onComplete, 5500);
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
            background: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
          }}
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: "spring", damping: 20, stiffness: 300 }}
        >
          {/* Floating book emojis */}
          <div className="relative">
            {Array.from({ length: 8 }, (_, i) => (
              <FloatingBook key={i} delay={0.3 + i * 0.15} index={i} />
            ))}
          </div>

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
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-secondary">
                <motion.div
                  className="h-full rounded-full relative overflow-hidden"
                  style={{
                    background: `linear-gradient(90deg, ${rank.color}, hsl(var(--primary)))`,
                    boxShadow: `0 0 12px ${rank.color}66, 0 0 24px hsl(var(--primary) / 0.3)`,
                  }}
                  initial={{ width: `${animatedProgress}%` }}
                  animate={{ width: `${animatedProgress}%` }}
                  transition={{ duration: 2.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  {/* Shimmer effect on the bar */}
                  <motion.div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
                    }}
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 0.5, ease: "easeInOut" }}
                  />
                </motion.div>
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
