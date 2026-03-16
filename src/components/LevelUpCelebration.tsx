import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy } from "lucide-react";
import type { RankInfo } from "@/lib/lq-engine";

interface LevelUpCelebrationProps {
  show: boolean;
  newRank: RankInfo;
  onComplete: () => void;
}

const EMOJIS = ['🎉', '🔥', '⚡', '🌟', '✨', '💎', '🏆', '🎊', '💥', '🚀', '📚', '🧠'];

function Particle({ delay, x, y }: { delay: number; x: number; y: number }) {
  const isEmoji = Math.random() > 0.4;
  const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];

  return (
    <motion.div
      className="absolute text-lg pointer-events-none"
      style={!isEmoji ? {
        width: 8,
        height: 8,
        borderRadius: '50%',
        backgroundColor: `hsl(${Math.random() * 360} 80% 60%)`,
      } : undefined}
      initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      animate={{
        opacity: [1, 1, 0],
        x: x,
        y: y,
        scale: [0, 1.5, 0.5],
        rotate: Math.random() * 360,
      }}
      transition={{ duration: 2, delay, ease: "easeOut" }}
    >
      {isEmoji ? emoji : null}
    </motion.div>
  );
}

export default function LevelUpCelebration({ show, newRank, onComplete }: LevelUpCelebrationProps) {
  const [particles] = useState(() =>
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      delay: Math.random() * 0.5,
      x: (Math.random() - 0.5) * 500,
      y: (Math.random() - 0.5) * 500 - 150,
    }))
  );

  useEffect(() => {
    if (show) {
      const timer = setTimeout(onComplete, 4000);
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backgroundColor: 'hsl(230 15% 8% / 0.9)' }}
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

          {/* Glow ring */}
          <motion.div
            className="absolute rounded-full"
            style={{
              width: 200,
              height: 200,
              background: `radial-gradient(circle, ${newRank.color}33 0%, transparent 70%)`,
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 3, 2.5], opacity: [0, 0.8, 0.3] }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />

          {/* Main content */}
          <motion.div
            className="relative text-center space-y-4"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", damping: 12, stiffness: 200 }}
          >
            {/* Trophy with emojis */}
            <motion.div
              className="relative"
              initial={{ rotate: -20, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", delay: 0.2, damping: 8 }}
            >
              <Trophy
                className="h-24 w-24 mx-auto drop-shadow-lg"
                style={{ color: newRank.color, filter: `drop-shadow(0 0 20px ${newRank.color})` }}
              />
              {/* Emoji burst from trophy */}
              {['🔥', '⚡', '✨', '💎', '🎉', '🌟'].map((e, i) => (
                <motion.span
                  key={i}
                  className="absolute text-2xl pointer-events-none"
                  style={{ left: '50%', top: '30%' }}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0 }}
                  animate={{
                    opacity: [0, 1, 0],
                    x: Math.cos((i / 6) * Math.PI * 2) * 80,
                    y: Math.sin((i / 6) * Math.PI * 2) * 80 - 30,
                    scale: [0, 1.3, 0],
                  }}
                  transition={{ delay: 0.5 + i * 0.1, duration: 1.2, ease: "easeOut" }}
                >
                  {e}
                </motion.span>
              ))}
            </motion.div>

            <motion.p
              className="text-sm font-semibold uppercase tracking-widest text-muted-foreground"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              Rank Up!
            </motion.p>

            <motion.div
              className="flex items-center justify-center gap-3"
              initial={{ y: 20, opacity: 0, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, type: "spring", damping: 10 }}
            >
              <span className="text-4xl">{newRank.emoji}</span>
              <h2
                className="text-4xl font-black tracking-tight"
                style={{ color: newRank.color, textShadow: `0 0 30px ${newRank.color}55` }}
              >
                {newRank.title}
              </h2>
            </motion.div>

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
