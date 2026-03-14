import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, hasReadBook } from "@/lib/local-profile";
import type { Tables } from "@/integrations/supabase/types";

export default function NextChallenge() {
  const [book, setBook] = useState<Tables<"books"> | null>(null);

  useEffect(() => {
    async function fetchChallenge() {
      const profile = getProfile();
      // Target difficulty: map LQ to difficulty level, aim slightly above
      const currentDifficulty = Math.min(10, Math.max(1, Math.round(profile.lqScore / 100) + 1));

      const { data } = await supabase
        .from("books")
        .select("*")
        .gte("difficulty_score", currentDifficulty)
        .order("difficulty_score", { ascending: true })
        .limit(10);

      if (data) {
        const unread = data.filter((b) => !hasReadBook(b.id));
        setBook(unread[0] || data[0] || null);
      }
    }
    fetchChallenge();
  }, []);

  if (!book) return null;

  return (
    <Link
      to={`/book/${book.id}`}
      className="group block rounded-2xl bg-card p-6 shadow-depth transition-all hover:shadow-glow hover:-translate-y-0.5"
    >
      <div className="flex items-center gap-2 text-primary mb-3">
        <Zap className="h-4 w-4" />
        <span className="text-xs font-semibold uppercase tracking-widest">Next Challenge</span>
      </div>
      <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
        {book.title}
      </h3>
      <p className="text-sm text-muted-foreground mt-1">{book.author}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-mono text-sm text-muted-foreground">
          Difficulty {book.difficulty_score}/10
        </span>
        <ArrowRight className="h-4 w-4 text-primary opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
      </div>
    </Link>
  );
}
