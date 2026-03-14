import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import DifficultyBreakdown from "@/components/DifficultyBreakdown";
import { supabase } from "@/integrations/supabase/client";
import { calculateLQGain, getRank } from "@/lib/lq-engine";
import { getProfile, addReadingEntry, hasReadBook } from "@/lib/local-profile";
import type { Tables } from "@/integrations/supabase/types";

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [book, setBook] = useState<Tables<"books"> | null>(null);
  const [loading, setLoading] = useState(true);
  const [alreadyRead, setAlreadyRead] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [lqGained, setLqGained] = useState(0);

  useEffect(() => {
    async function fetch() {
      if (!id) return;
      const { data } = await supabase.from("books").select("*").eq("id", id).single();
      setBook(data);
      setAlreadyRead(hasReadBook(id));
      setLoading(false);
    }
    fetch();
  }, [id]);

  const handleMarkAsRead = () => {
    if (!book) return;
    const profile = getProfile();
    const gain = calculateLQGain(profile.lqScore, book.difficulty_score);

    addReadingEntry({
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookDifficulty: book.difficulty_score,
      bookGenre: book.genre,
      lqGained: gain,
      completedAt: new Date().toISOString(),
    });

    setLqGained(gain);
    setJustCompleted(true);
    setAlreadyRead(true);

    // Notify dashboard
    window.dispatchEvent(new Event("lexis-profile-update"));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-card rounded-lg animate-pulse" />
        <div className="h-64 bg-card rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Book not found</p>
        <Button variant="ghost" onClick={() => navigate("/search")} className="mt-4">
          Back to Search
        </Button>
      </div>
    );
  }

  const profile = getProfile();
  const potentialGain = calculateLQGain(profile.lqScore, book.difficulty_score);

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Back */}
      <Button variant="ghost" onClick={() => navigate(-1)} className="text-muted-foreground -ml-2">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back
      </Button>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">{book.title}</h1>
            <p className="text-lg text-muted-foreground mt-1">{book.author}</p>
          </div>
          <Badge variant="secondary" className="text-sm shrink-0">{book.genre}</Badge>
        </div>

        {book.synopsis && (
          <p className="text-muted-foreground mt-4 leading-relaxed">{book.synopsis}</p>
        )}
      </motion.div>

      {/* Difficulty breakdown */}
      <DifficultyBreakdown
        lexicalDensity={book.lexical_density}
        syntacticComplexity={book.syntactic_complexity}
        abstractness={book.abstractness}
        difficultyScore={book.difficulty_score}
      />

      {/* Action */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-2xl bg-card p-6 shadow-depth"
      >
        <AnimatePresence mode="wait">
          {justCompleted ? (
            <motion.div
              key="completed"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-3"
            >
              <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
              <p className="text-lg font-bold text-foreground">Challenge Complete!</p>
              <p className="font-mono text-3xl font-black text-gradient">+{lqGained} LQ</p>
              <p className="text-sm text-muted-foreground">
                New rank: {getRank(profile.lqScore).title}
              </p>
            </motion.div>
          ) : alreadyRead ? (
            <motion.div key="read" className="text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">You've already completed this book</p>
            </motion.div>
          ) : (
            <motion.div key="action" className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Complete this challenge</p>
                <p className="font-mono text-xl font-bold text-primary">+{potentialGain} LQ</p>
              </div>
              <Button
                onClick={handleMarkAsRead}
                className="rounded-xl shadow-glow gap-2"
                size="lg"
              >
                <Zap className="h-4 w-4" />
                Mark as Read
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
