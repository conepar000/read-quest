import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, Zap, BookOpen, BookPlus, Lock, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import DifficultyBreakdown from "@/components/DifficultyBreakdown";
import LevelUpCelebration from "@/components/LevelUpCelebration";
import ProgressToast from "@/components/ProgressToast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { calculateLQGain, getRank, getDifficultyColor, canReadBook, getRequiredLQ } from "@/lib/lq-engine";
import { getProfile, saveProfile, toggleGuestWishlist, addReadingEntry, hasReadBook, addToQueue, isInQueue } from "@/lib/local-profile";
import { checkAndUnlockAchievements } from "@/lib/achievements";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isGuest } = useAuth();
  const [book, setBook] = useState<Tables<"books"> | null>(null);
  const [loading, setLoading] = useState(true);
  const [alreadyRead, setAlreadyRead] = useState(false);
  const [inQueue, setInQueue] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [lqGained, setLqGained] = useState(0);
  const [newScore, setNewScore] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [showProgressToast, setShowProgressToast] = useState(false);
  const [newRankInfo, setNewRankInfo] = useState<any>(null);

  useEffect(() => {
    async function fetch() {
      if (!id) return;
      const { data } = await supabase.from("books").select("*").eq("id", id).single();
      setBook(data);
      setAlreadyRead(hasReadBook(id));
      setInQueue(isInQueue(id));
      if (isGuest) setInWishlist(getProfile().wishlist?.includes(id) ?? false);
      // Check wishlist
      if (user) {
        const { data: wl } = await supabase
          .from("wishlist")
          .select("id")
          .eq("user_id", user.id)
          .eq("book_id", id)
          .maybeSingle();
        setInWishlist(!!wl);
      }
      setLoading(false);
    }
    fetch();
  }, [id, user, isGuest]);

  const handleAddToQueue = () => {
    if (!book) return;
    addToQueue({
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookCoverUrl: book.cover_url || undefined,
      addedAt: new Date().toISOString(),
    });
    setInQueue(true);
    window.dispatchEvent(new Event("lexis-profile-update"));
  };

  const handleToggleWishlist = async () => {
    if (book && isGuest) {
      setInWishlist(toggleGuestWishlist(book.id));
      return;
    }
    if (!book || !user) return;
    if (inWishlist) {
      await supabase.from("wishlist").delete().eq("user_id", user.id).eq("book_id", book.id);
      setInWishlist(false);
      toast.success("Removed from wishlist");
    } else {
      await supabase.from("wishlist").insert({ user_id: user.id, book_id: book.id });
      setInWishlist(true);
      toast.success("Added to wishlist ❤️");
    }
  };

  const handleMarkAsRead = async () => {
    if (!book || hasReadBook(book.id)) return;
    const profileBefore = getProfile();
    const rankBefore = getRank(profileBefore.lqScore);

    if (!canReadBook(profileBefore.lqScore, Number(book.difficulty_score))) {
      toast.error("Read easier books to unlock this challenge first.");
      return;
    }

    if (!user && !isGuest) {
      toast.error("Please sign in to track your reading.");
      return;
    }

    let gain = calculateLQGain(profileBefore.lqScore, Number(book.difficulty_score), book.page_count ?? undefined);
    let newLqScore = profileBefore.lqScore + gain;

    if (user) {
    // Server-side: trigger validates unlock + computes lq_gained from books.difficulty_score
    const { data: inserted, error: insertError } = await supabase
      .from("reading_history")
      .insert({ user_id: user.id, book_id: book.id, lq_gained: 0 })
      .select("lq_gained")
      .single();

    if (insertError || !inserted) {
      toast.error(insertError?.message || "Could not record reading.");
      return;
    }

    gain = inserted.lq_gained;

    // Server trigger recalculated profiles.lq_score — fetch authoritative value
    const { data: refreshed } = await supabase
      .from("profiles")
      .select("lq_score")
      .eq("id", user.id)
      .single();

    newLqScore = refreshed?.lq_score ?? profileBefore.lqScore + gain;
    }

    // Mirror in local cache so UI/history stays in sync
    const profileAfter = addReadingEntry({
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      bookDifficulty: Number(book.difficulty_score),
      bookGenre: book.genre,
      bookCoverUrl: book.cover_url || undefined,
      lqGained: gain,
      completedAt: new Date().toISOString(),
    });
    profileAfter.lqScore = newLqScore;
    saveProfile(profileAfter);

    if (user) {
    const newBadges = await checkAndUnlockAchievements(user.id, newLqScore);
    if (newBadges.length > 0) {
      toast.success(`🏆 ${newBadges.length} new badge${newBadges.length > 1 ? "s" : ""} unlocked!`);
    }
    }

    const rankAfter = getRank(newLqScore);
    setLqGained(gain);
    setNewScore(newLqScore);
    setJustCompleted(true);
    setAlreadyRead(true);
    setInQueue(false);

    setShowProgressToast(true);

    if (rankAfter.title !== rankBefore.title) {
      setTimeout(() => {
        setNewRankInfo(rankAfter);
        setShowLevelUp(true);
      }, 2000);
    }

    window.dispatchEvent(new Event("lexis-profile-update"));
  };

  const handleLevelUpComplete = useCallback(() => setShowLevelUp(false), []);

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
  const potentialGain = calculateLQGain(profile.lqScore, Number(book.difficulty_score), book.page_count || undefined);
  const diffColor = getDifficultyColor(Number(book.difficulty_score));
  const locked = !canReadBook(profile.lqScore, Number(book.difficulty_score));
  const requiredLQ = getRequiredLQ(Number(book.difficulty_score));

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {newRankInfo && (
        <LevelUpCelebration
          show={showLevelUp}
          newRank={newRankInfo}
          onComplete={handleLevelUpComplete}
        />
      )}

      <ProgressToast
        show={showProgressToast}
        lqGained={lqGained}
        newScore={newScore}
        onComplete={() => setShowProgressToast(false)}
      />

      <Button variant="ghost" onClick={() => navigate(-1)} className="text-muted-foreground -ml-2">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back
      </Button>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex gap-6">
          {book.cover_url && (
            <img
              src={book.cover_url}
              alt={`${book.title} cover`}
              className="w-24 h-36 rounded-xl object-cover shadow-depth shrink-0 bg-secondary"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{book.title}</h1>
                <p className="text-lg text-muted-foreground mt-1">{book.author}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleToggleWishlist}
                  aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                  className={inWishlist ? "text-red-400 hover:text-red-300" : "text-muted-foreground hover:text-red-400"}
                >
                  <Heart className={`h-5 w-5 ${inWishlist ? "fill-current" : ""}`} />
                </Button>
                <Badge variant="secondary" className="text-sm">{book.genre}</Badge>
              </div>
            </div>
            <div className="flex items-center gap-3 mt-3">
              <span className="font-mono text-lg font-bold" style={{ color: diffColor }}>
                {Number(book.difficulty_score)}/10
              </span>
              {book.page_count && (
                <span className="text-sm text-muted-foreground">
                  · {book.page_count} pages
                </span>
              )}
              {locked && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-lg">
                  <Lock className="h-3 w-3" /> Locked
                </span>
              )}
            </div>
          </div>
        </div>
        {book.synopsis && (
          <p className="text-muted-foreground mt-4 leading-relaxed">{book.synopsis}</p>
        )}
      </motion.div>

      <DifficultyBreakdown
        lexicalDensity={book.lexical_density}
        syntacticComplexity={book.syntactic_complexity}
        abstractness={book.abstractness}
        difficultyScore={Number(book.difficulty_score)}
      />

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
                New rank: {getRank(profile.lqScore).emoji} {getRank(profile.lqScore).title}
              </p>
            </motion.div>
          ) : alreadyRead ? (
            <motion.div key="read" className="text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">You've already completed this book</p>
            </motion.div>
          ) : locked ? (
            <motion.div key="locked" className="text-center space-y-3">
              <Lock className="h-10 w-10 text-muted-foreground mx-auto" />
              <p className="text-lg font-bold text-foreground">Book Locked</p>
              <p className="text-sm text-muted-foreground">
                Reach <span className="font-mono font-bold text-primary">{requiredLQ} LQ</span> to unlock this book.
                Read easier books to level up first!
              </p>
              <div className="text-xs text-muted-foreground">
                Your LQ: <span className="font-mono font-bold">{profile.lqScore}</span> / {requiredLQ} needed
              </div>
            </motion.div>
          ) : (
            <motion.div key="action" className="space-y-4">
              <div className="flex items-center justify-between">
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
              </div>
              {!inQueue && (
                <Button
                  variant="outline"
                  onClick={handleAddToQueue}
                  className="w-full gap-2 rounded-xl"
                >
                  <BookPlus className="h-4 w-4" />
                  Add to Reading Queue
                </Button>
              )}
              {inQueue && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center">
                  <BookOpen className="h-4 w-4" />
                  In your reading queue
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
