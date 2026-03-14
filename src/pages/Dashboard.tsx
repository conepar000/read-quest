import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import LQScoreDisplay from "@/components/LQScoreDisplay";
import NextChallenge from "@/components/NextChallenge";
import ReadingHistory from "@/components/ReadingHistory";
import { getProfile, getAverageDifficulty } from "@/lib/local-profile";
import type { UserProfile } from "@/lib/local-profile";

export default function Dashboard() {
  const [profile, setProfile] = useState<UserProfile>(getProfile());

  useEffect(() => {
    // Listen for profile updates from other components
    const handler = () => setProfile(getProfile());
    window.addEventListener("lexis-profile-update", handler);
    return () => window.removeEventListener("lexis-profile-update", handler);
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

      {/* History */}
      <ReadingHistory entries={profile.readingHistory} />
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
