import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Sparkles, Loader2, BookPlus, ChevronDown, ScanBarcode, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import GuestSignIn from "@/components/GuestSignIn";
import { useToast } from "@/hooks/use-toast";
import { getDifficultyColor, getDifficultyLabel } from "@/lib/lq-engine";

const GENRE_OPTIONS = [
  "Fiction",
  "Non-Fiction",
  "Memoir",
  "Self-Help",
  "Sci-Fi",
  "Fantasy",
  "Thriller",
  "Classic",
  "Philosophy",
  "History",
  "Children",
];

interface LookupResult {
  meta: {
    isbn: string;
    title: string;
    author: string;
    synopsis: string;
    cover_url: string | null;
    page_count: number | null;
    genre: string;
  };
  ai: {
    difficulty_score: number;
    lexical_density: number;
    syntactic_complexity: number;
    abstractness: number;
    reasoning: string;
  };
}

export default function AddBookPanel({ onAdded }: { onAdded?: () => void }) {
  const { user, isGuest } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"isbn" | "manual">("isbn");

  // ISBN mode
  const [isbn, setIsbn] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);

  // Manual mode
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genre, setGenre] = useState("Fiction");
  const [pages, setPages] = useState("");
  const [difficulty, setDifficulty] = useState("5.0");

  const [saving, setSaving] = useState(false);

  const reset = () => {
    setIsbn("");
    setResult(null);
    setTitle("");
    setAuthor("");
    setGenre("Fiction");
    setPages("");
    setDifficulty("5.0");
  };

  const lookup = async () => {
    const clean = isbn.replace(/[^0-9Xx]/g, "");
    if (clean.length !== 10 && clean.length !== 13) {
      toast({ title: "Invalid ISBN", description: "Enter a 10 or 13 digit ISBN.", variant: "destructive" });
      return;
    }
    setLookingUp(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("lookup-book", {
        body: { isbn: clean },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data as LookupResult);
    } catch (e) {
      toast({
        title: "Book not found",
        description: e instanceof Error ? e.message : "Couldn't find that ISBN. Try manual entry instead.",
        variant: "destructive",
      });
    } finally {
      setLookingUp(false);
    }
  };

  const saveBook = async (book: {
    title: string;
    author: string;
    synopsis: string;
    cover_url: string | null;
    genre: string;
    difficulty_score: number;
    lexical_density: number;
    syntactic_complexity: number;
    abstractness: number;
    page_count: number | null;
  }) => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("books").insert({
        ...book,
        added_by: user.id,
      });
      if (error) throw error;
      toast({ title: "Book added! 📚", description: `"${book.title}" is now in your catalog.` });
      reset();
      setOpen(false);
      onAdded?.();
    } catch (e) {
      toast({
        title: "Couldn't add book",
        description: e instanceof Error ? e.message : "Something went wrong.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveManual = () => {
    if (!title.trim() || !author.trim()) {
      toast({ title: "Missing info", description: "Title and author are required.", variant: "destructive" });
      return;
    }
    const d = Math.min(10, Math.max(1, parseFloat(difficulty) || 5));
    const pageCount = pages ? parseInt(pages, 10) : null;
    saveBook({
      title: title.trim(),
      author: author.trim(),
      synopsis: pageCount ? `A ${genre} book, ${pageCount} pages.` : `A ${genre} book.`,
      cover_url: null,
      genre,
      difficulty_score: Math.round(d * 10) / 10,
      lexical_density: Math.min(1, d / 10),
      syntactic_complexity: Math.min(1, d / 10),
      abstractness: Math.min(1, d / 10),
      page_count: pageCount && !isNaN(pageCount) ? pageCount : null,
    });
  };

  const diff = result ? Math.round(result.ai.difficulty_score * 10) / 10 : null;
  if (isGuest) return <GuestSignIn feature="Add your own book" />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12 }}
      className="rounded-2xl bg-card shadow-depth overflow-hidden"
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <BookPlus className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Add your own book</p>
            <p className="text-xs text-muted-foreground">
              Look up by ISBN for an AI difficulty rating, or enter details manually
            </p>
          </div>
        </div>
        <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-border/50 px-5 py-5">
              {/* Mode toggle */}
              <div className="flex gap-2">
                <button
                  onClick={() => setMode("isbn")}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    mode === "isbn"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ScanBarcode className="h-4 w-4" /> ISBN Lookup
                </button>
                <button
                  onClick={() => setMode("manual")}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    mode === "manual"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <PenLine className="h-4 w-4" /> Manual Entry
                </button>
              </div>

              {mode === "isbn" ? (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={isbn}
                      onChange={(e) => setIsbn(e.target.value)}
                      placeholder="Enter ISBN (e.g. 9780140449136)"
                      className="h-11 rounded-xl bg-secondary border-0"
                      onKeyDown={(e) => e.key === "Enter" && lookup()}
                    />
                    <Button onClick={lookup} disabled={lookingUp} className="h-11 rounded-xl px-4">
                      {lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    </Button>
                  </div>

                  {result && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl bg-secondary/60 p-4 space-y-3"
                    >
                      <div className="flex gap-3">
                        {result.meta.cover_url ? (
                          <img
                            src={result.meta.cover_url}
                            alt={result.meta.title}
                            className="h-24 w-16 rounded-lg object-cover shadow-depth"
                          />
                        ) : (
                          <div className="flex h-24 w-16 items-center justify-center rounded-lg bg-muted text-2xl">📖</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground leading-tight">{result.meta.title}</p>
                          <p className="text-sm text-muted-foreground">{result.meta.author}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {result.meta.genre}
                            {result.meta.page_count ? ` · ${result.meta.page_count} pages` : ""}
                          </p>
                          {diff !== null && (
                            <div className="mt-2 flex items-center gap-2">
                              <span
                                className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                                style={{ backgroundColor: getDifficultyColor(diff), color: "white" }}
                              >
                                {diff.toFixed(1)} · {getDifficultyLabel(diff)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      {result.ai.reasoning && (
                        <p className="text-xs text-muted-foreground italic">"{result.ai.reasoning}"</p>
                      )}
                      <Button
                        onClick={() =>
                          saveBook({
                            title: result.meta.title,
                            author: result.meta.author,
                            synopsis: result.meta.synopsis,
                            cover_url: result.meta.cover_url,
                            genre: GENRE_OPTIONS.includes(result.meta.genre) ? result.meta.genre : "Fiction",
                            difficulty_score: diff ?? 5,
                            lexical_density: result.ai.lexical_density,
                            syntactic_complexity: result.ai.syntactic_complexity,
                            abstractness: result.ai.abstractness,
                            page_count: result.meta.page_count,
                          })
                        }
                        disabled={saving}
                        className="w-full rounded-xl"
                      >
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                        Add to my catalog
                      </Button>
                    </motion.div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title *"
                    className="h-11 rounded-xl bg-secondary border-0"
                  />
                  <Input
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Author *"
                    className="h-11 rounded-xl bg-secondary border-0"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="h-11 rounded-xl bg-secondary px-3 text-sm text-foreground border-0"
                    >
                      {GENRE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <Input
                      value={pages}
                      onChange={(e) => setPages(e.target.value.replace(/\D/g, ""))}
                      placeholder="Pages"
                      inputMode="numeric"
                      className="h-11 rounded-xl bg-secondary border-0"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Difficulty (1.0 – 10.0)</span>
                      <span
                        className="rounded-full px-2 py-0.5 font-bold text-white"
                        style={{ backgroundColor: getDifficultyColor(parseFloat(difficulty) || 5) }}
                      >
                        {(parseFloat(difficulty) || 5).toFixed(1)} · {getDifficultyLabel(parseFloat(difficulty) || 5)}
                      </span>
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      step="0.1"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="w-full accent-primary"
                    />
                  </div>
                  <Button onClick={saveManual} disabled={saving} className="w-full rounded-xl">
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Add to my catalog
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
