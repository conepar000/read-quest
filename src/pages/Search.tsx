import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search as SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import BookCard from "@/components/BookCard";
import AddBookPanel from "@/components/AddBookPanel";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

const GENRES = [
  "All",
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

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string>("All");
  const [books, setBooks] = useState<Tables<"books">[]>([]);
  const [loading, setLoading] = useState(true);

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(async () => {
      setLoading(true);
      let q = supabase.from("books").select("*").order("difficulty_score", { ascending: true });

      if (query.trim()) {
        q = q.or(`title.ilike.%${query}%,author.ilike.%${query}%`);
      }

      if (genre !== "All") {
        q = q.eq("genre", genre);
      }

      const { data } = await q;
      setBooks(data || []);
      setLoading(false);
    }, 200);

    return () => clearTimeout(timeout);
  }, [query, genre, refreshKey]);

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Search Books</h1>
        <p className="text-muted-foreground mt-1">Find your next challenge</p>
      </motion.div>

      <AddBookPanel onAdded={() => setRefreshKey((k) => k + 1)} />

      {/* Search input */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative"
      >
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title or author..."
          className="h-12 rounded-xl bg-card border-0 pl-11 shadow-depth text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary"
        />
      </motion.div>

      {/* Genre filter chips */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin"
      >
        {GENRES.map((g) => (
          <button
            key={g}
            onClick={() => setGenre(g)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              genre === g
                ? "bg-primary text-primary-foreground shadow-depth"
                : "bg-card text-muted-foreground hover:text-foreground hover:bg-card/80"
            }`}
          >
            {g}
          </button>
        ))}
      </motion.div>
      {/* Results */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-card shadow-depth animate-pulse" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">No books found</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book, i) => (
            <BookCard key={book.id} book={book} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
