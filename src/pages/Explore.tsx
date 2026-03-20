import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, Sparkles, ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BookCard from "@/components/BookCard";
import ExploreChat from "@/components/ExploreChat";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, hasReadBook } from "@/lib/local-profile";
import { getRank } from "@/lib/lq-engine";
import type { Tables } from "@/integrations/supabase/types";

const GENRES = [
  "Fiction", "Philosophy", "Science Fiction", "Fantasy", "Horror",
  "Classic", "Modernist", "Dystopian", "Magical Realism", "Gothic",
  "Satire", "Adventure", "Post-Apocalyptic",
];

const MOODS = [
  { label: "Something easy & fun", maxDiff: 4 },
  { label: "A good challenge", minDiff: 4, maxDiff: 7 },
  { label: "Push my limits", minDiff: 7 },
  { label: "Surprise me", minDiff: 0 },
];

export default function ExplorePage() {
  const [step, setStep] = useState(0);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedMood, setSelectedMood] = useState<typeof MOODS[number] | null>(null);
  const [results, setResults] = useState<Tables<"books">[]>([]);
  const [loading, setLoading] = useState(false);

  const profile = getProfile();
  const rank = getRank(profile.lqScore);

  const toggleGenre = (g: string) => {
    setSelectedGenres(prev =>
      prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]
    );
  };

  const fetchRecommendations = async () => {
    setLoading(true);
    let q = supabase.from("books").select("*");

    if (selectedGenres.length > 0) {
      q = q.in("genre", selectedGenres);
    }

    if (selectedMood && selectedMood.label !== "Surprise me") {
      if (selectedMood.minDiff !== undefined) {
        q = q.gte("difficulty_score", selectedMood.minDiff);
      }
      if (selectedMood.maxDiff !== undefined) {
        q = q.lte("difficulty_score", selectedMood.maxDiff);
      }
    }

    q = q.order("difficulty_score", { ascending: true });
    const { data } = await q;

    const unread = (data || []).filter(b => !hasReadBook(b.id));
    const currentDiff = profile.lqScore / 100;

    const sorted = unread.sort((a, b) => {
      const aDist = Math.abs(Number(a.difficulty_score) - (currentDiff + 1));
      const bDist = Math.abs(Number(b.difficulty_score) - (currentDiff + 1));
      return aDist - bDist;
    });

    setResults(sorted.slice(0, 6));
    setLoading(false);
    setStep(2);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <Compass className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Explore</h1>
        </div>
        <p className="text-muted-foreground mt-1">
          Discover your next read based on your {rank.emoji} {rank.title} level
        </p>
      </motion.div>

      <Tabs defaultValue="browse" className="w-full">
        <TabsList className="grid w-full grid-cols-2 rounded-xl bg-secondary p-1">
          <TabsTrigger value="browse" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Compass className="h-4 w-4 mr-2" />
            Browse
          </TabsTrigger>
          <TabsTrigger value="chat" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <MessageCircle className="h-4 w-4 mr-2" />
            AI Coach
          </TabsTrigger>
        </TabsList>

        <TabsContent value="browse" className="mt-6">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="genres"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="rounded-2xl bg-card p-6 shadow-depth space-y-5"
              >
                <div>
                  <h2 className="text-lg font-bold text-foreground">What genres interest you?</h2>
                  <p className="text-sm text-muted-foreground mt-1">Pick as many as you like</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {GENRES.map(g => (
                    <button
                      key={g}
                      onClick={() => toggleGenre(g)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                        selectedGenres.includes(g)
                          ? 'bg-primary text-primary-foreground shadow-glow'
                          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <Button
                  onClick={() => setStep(1)}
                  className="w-full rounded-xl gap-2"
                  size="lg"
                  disabled={selectedGenres.length === 0}
                >
                  Next <ArrowRight className="h-4 w-4" />
                </Button>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="mood"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="rounded-2xl bg-card p-6 shadow-depth space-y-5"
              >
                <div>
                  <h2 className="text-lg font-bold text-foreground">What are you in the mood for?</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Current LQ: <span className="font-mono font-bold text-primary">{profile.lqScore}</span>
                  </p>
                </div>
                <div className="grid gap-3">
                  {MOODS.map(mood => (
                    <button
                      key={mood.label}
                      onClick={() => {
                        setSelectedMood(mood);
                        setTimeout(fetchRecommendations, 100);
                      }}
                      className={`p-4 rounded-xl text-left text-sm font-medium transition-all border ${
                        selectedMood?.label === mood.label
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-secondary/50 text-secondary-foreground hover:border-primary/50'
                      }`}
                    >
                      {mood.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-bold text-foreground">Recommended for you</h2>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { setStep(0); setSelectedGenres([]); setSelectedMood(null); }}>
                    Start over
                  </Button>
                </div>

                {loading ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="h-32 rounded-2xl bg-card shadow-depth animate-pulse" />
                    ))}
                  </div>
                ) : results.length === 0 ? (
                  <div className="rounded-2xl bg-card p-8 shadow-depth text-center">
                    <p className="text-muted-foreground">No unread books match. Try different genres!</p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {results.map((book, i) => (
                      <BookCard key={book.id} book={book} index={i} />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </TabsContent>

        <TabsContent value="chat" className="mt-6">
          <ExploreChat />
        </TabsContent>
      </Tabs>
    </div>
  );
}
