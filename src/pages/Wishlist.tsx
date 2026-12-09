import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getDifficultyColor } from "@/lib/lq-engine";
import type { Tables } from "@/integrations/supabase/types";
import { getProfile, toggleGuestWishlist } from "@/lib/local-profile";

interface WishlistItem {
  id: string;
  book_id: string;
  added_at: string;
  books: Tables<"books">;
}

export default function WishlistPage() {
  const { user, isGuest } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWishlist = async () => {
    if (isGuest) {
      const ids = getProfile().wishlist ?? [];
      if (ids.length === 0) { setItems([]); setLoading(false); return; }
      const { data } = await supabase.from("books").select("*").in("id", ids);
      setItems((data ?? []).map(book => ({ id: book.id, book_id: book.id, added_at: "", books: book })));
      setLoading(false);
      return;
    }
    if (!user) return;
    const { data } = await supabase
      .from("wishlist")
      .select("id, book_id, added_at, books(*)")
      .eq("user_id", user.id)
      .order("added_at", { ascending: false });
    setItems((data as any) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchWishlist();
  }, [user, isGuest]);

  const handleRemove = async (id: string) => {
    if (isGuest) {
      toggleGuestWishlist(id);
      setItems(prev => prev.filter(i => i.id !== id));
      return;
    }
    await supabase.from("wishlist").delete().eq("id", id);
    setItems(prev => prev.filter(i => i.id !== id));
  };

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <Heart className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Wishlist</h1>
        </div>
        <p className="text-muted-foreground mt-1">Books you want to read someday</p>
      </motion.div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 rounded-2xl bg-card shadow-depth animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-card p-12 shadow-depth text-center space-y-3">
          <Heart className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">Your wishlist is empty</p>
          <Link to="/search">
            <Button variant="outline" className="rounded-xl">Browse Books</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <AnimatePresence>
            {items.map((item, i) => {
              const book = item.books;
              const diffColor = getDifficultyColor(Number(book.difficulty_score));
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Link
                    to={`/book/${book.id}`}
                    className="group block rounded-2xl bg-card p-5 shadow-depth transition-all hover:shadow-glow hover:-translate-y-0.5 relative"
                  >
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRemove(item.id);
                      }}
                      className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <div className="flex gap-4">
                      {book.cover_url && (
                        <img
                          src={book.cover_url}
                          alt=""
                          className="w-12 h-[72px] rounded-lg object-cover shrink-0 bg-secondary"
                          loading="lazy"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {book.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-0.5">{book.author}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className="text-xs">{book.genre}</Badge>
                          <span className="font-mono text-xs" style={{ color: diffColor }}>
                            {Number(book.difficulty_score)}/10
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
