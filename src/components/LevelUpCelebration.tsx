import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy } from "lucide-react";
import type { RankInfo } from "@/lib/lq-engine";

interface LevelUpCelebrationProps {
  show: boolean;
  newRank: RankInfo;
  onComplete: () => void;
}

function Particle({ delay, x, y }: { delay: number; x: number; y: number }) {
  return (
    <motion.div
      className="absolute w-2 h-2 rounded-full"
      style={{ backgroundColor: `hsl(${Math.random() * 360} 80% 60%)` }}
      initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      animate={{
        opacity: [1, 1, 0],
        x: x,
        y: y,
        scale: [1, 1.5, 0],
      }}
      transition={{ duration: 1.5, delay, ease: "easeOut" }}
    />
  );
}

export default function LevelUpCelebration({ show, newRank, onComplete }: LevelUpCelebrationProps) {
  const [particles] = useState(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      delay: Math.random() * 0.3,
      x: (Math.random() - 0.5) * 300,
      y: (Math.random() - 0.5) * 300 - 100,
    }))
  );

  useEffect(() => {
    if (show) {
      const timer = setTimeout(onComplete, 3500);
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onComplete}
        >
          {/* Particles */}
          <div className="absolute top-1/2 left-1/2">
            {particles.map((p) => (
              <Particle key={p.id} delay={p.delay} x={p.x} y={p.y} />
            ))}
          </div>

          {/* Main content */}
          <motion.div
            className="relative text-center space-y-4"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", damping: 12, stiffness: 200 }}
          >
            <motion.div
              initial={{ rotate: -20, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", delay: 0.2, damping: 8 }}
            >
              <Trophy
                className="h-20 w-20 mx-auto"
                style={{ color: newRank.color }}
              />
            </motion.div>

            <motion.p
              className="text-sm font-semibold uppercase tracking-widest text-muted-foreground"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              Rank Up!
            </motion.p>

            <motion.h2
              className="text-4xl font-black tracking-tight"
              style={{ color: newRank.color }}
              initial={{ y: 20, opacity: 0, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, type: "spring", damping: 10 }}
            >
              {newRank.title}
            </motion.h2>

            <motion.p
              className="text-sm text-muted-foreground"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              Tap anywhere to continue
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
