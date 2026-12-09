import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Trophy, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import GuestSignIn from "@/components/GuestSignIn";

interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  category: string;
}

export default function AchievementsPage() {
  const { user, isGuest } = useAuth();
  const [all, setAll] = useState<Achievement[]>([]);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("achievements").select("*").order("category"),
      supabase.from("user_achievements").select("achievement_id").eq("user_id", user.id),
    ]).then(([{ data: achievements }, { data: userAch }]) => {
      setAll((achievements as Achievement[]) || []);
      setUnlocked(new Set((userAch || []).map((a: any) => a.achievement_id)));
      setLoading(false);
    });
  }, [user]);

  if (isGuest) return <GuestSignIn feature="Achievement badges" />;

  const categories = [
    { key: "milestone", label: "Milestones" },
    { key: "difficulty", label: "Difficulty" },
    { key: "rank", label: "Ranks" },
    { key: "variety", label: "Variety" },
    { key: "lq", label: "LQ Score" },
  ];

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <Trophy className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Achievements</h1>
        </div>
        <p className="text-muted-foreground mt-1">
          {unlocked.size}/{all.length} badges unlocked
        </p>
      </motion.div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-28 rounded-2xl bg-card shadow-depth animate-pulse" />
          ))}
        </div>
      ) : (
        categories.map(cat => {
          const items = all.filter(a => a.category === cat.key);
          if (items.length === 0) return null;
          return (
            <div key={cat.key} className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                {cat.label}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((ach, i) => {
                  const isUnlocked = unlocked.has(ach.id);
                  return (
                    <motion.div
                      key={ach.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`rounded-2xl p-5 shadow-depth transition-all ${
                        isUnlocked
                          ? "bg-card border border-primary/30 shadow-glow"
                          : "bg-card/50 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-3xl">{isUnlocked ? ach.emoji : "🔒"}</span>
                        <div className="min-w-0">
                          <p className={`font-semibold text-sm ${isUnlocked ? "text-foreground" : "text-muted-foreground"}`}>
                            {ach.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{ach.description}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
