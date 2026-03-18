import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import LQScoreDisplay from "@/components/LQScoreDisplay";
import NextChallenge from "@/components/NextChallenge";
import ReadingHistory from "@/components/ReadingHistory";
import ReadingQueue from "@/components/ReadingQueue";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { getAverageDifficulty, getProfile } from "@/lib/local-profile";
import type { UserProfile } from "@/lib/local-profile";

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(getProfile());

  const refreshProfile = () => setProfile(getProfile());

  useEffect(() => {
    window.addEventListener("lexis-profile-update", refreshProfile);
    return () => window.removeEventListener("lexis-profile-update", refreshProfile);
  }, []);

  const avgDiff = getAverageDifficulty();
  const booksCompleted = profile.readingHistory.length;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Track your literary ascent</p>
      </motion.div>

      {/* Inspirational quote card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center"
      >
        <p className="text-sm italic text-foreground/80">
          "A reader lives a thousand lives before he dies. The man who never reads lives only one."
        </p>
        <p className="text-xs font-bold uppercase tracking-widest text-primary mt-2">
          YOU CHOOSE WHAT YOU CONSUME
        </p>
      </motion.div>

      {/* LQ + Stats */}
      <div className="grid gap-6 md:grid-cols-2">
        <LQScoreDisplay score={profile.lqScore} />

        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Books Completed" value={booksCompleted.toString()} />
          <StatCard label="Avg Difficulty" value={avgDiff > 0 ? avgDiff.toString() : "—"} />
          <div className="col-span-2">
            <NextChallenge />
          </div>
        </div>
      </div>

      {/* Reading Queue */}
      <ReadingQueue entries={profile.readingQueue} onUpdate={refreshProfile} />

      {/* History */}
      <ReadingHistory entries={profile.readingHistory} onUpdate={refreshProfile} />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-card p-5 shadow-depth"
    >
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
      <span className="font-mono text-3xl font-bold text-foreground">{value}</span>
    </motion.div>
  );
}
