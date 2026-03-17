import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";
import { getDifficultyColor } from "@/lib/lq-engine";
import { supabase } from "@/integrations/supabase/client";
import { removeReadingEntry } from "@/lib/local-profile";
import type { ReadingEntry } from "@/lib/local-profile";

interface ReadingHistoryProps {
  entries: ReadingEntry[];
  onUpdate?: () => void;
}

export default function ReadingHistory({ entries, onUpdate }: ReadingHistoryProps) {
  const [coverMap, setCoverMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const missingIds = entries
      .filter(e => !e.bookCoverUrl)
      .map(e => e.bookId);
    if (missingIds.length === 0) return;

    const uniqueIds = [...new Set(missingIds)];
    supabase
      .from("books")
      .select("id, cover_url")
      .in("id", uniqueIds)
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, string> = {};
        data.forEach(b => { if (b.cover_url) map[b.id] = b.cover_url; });
        setCoverMap(map);
      });
  }, [entries]);

  const handleRemove = (bookId: string, completedAt: string) => {
    removeReadingEntry(bookId, completedAt);
    window.dispatchEvent(new Event("lexis-profile-update"));
    onUpdate?.();
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl bg-card p-8 shadow-depth text-center">
        <p className="text-muted-foreground text-sm">
          No books completed yet. Search for a book and start your ascent.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-card shadow-depth overflow-hidden">
      <div className="p-5 border-b border-border/50">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Reading History
        </h3>
      </div>
      <div className="divide-y divide-border/30">
        <AnimatePresence>
          {entries.map((entry, i) => {
            const diffColor = getDifficultyColor(entry.bookDifficulty);
            return (
              <motion.div
                key={entry.bookId + entry.completedAt}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: -50, height: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 px-5 py-4 group"
              >
                {/* Book cover thumbnail */}
                {(entry.bookCoverUrl || coverMap[entry.bookId]) ? (
                  <img
                    src={entry.bookCoverUrl || coverMap[entry.bookId]}
                    alt=""
                    className="w-8 h-12 rounded object-cover bg-secondary shrink-0"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-8 h-12 rounded bg-secondary shrink-0 flex items-center justify-center text-xs text-muted-foreground">
                    📖
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{entry.bookTitle}</p>
                  <p className="text-xs text-muted-foreground">{entry.bookAuthor}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Badge
                    variant="secondary"
                    className="text-xs font-mono"
                    style={{ color: diffColor }}
                  >
                    {entry.bookDifficulty}/10
                  </Badge>
                  <span className="font-mono text-sm font-bold text-primary">
                    +{entry.lqGained}
                  </span>
                  <button
                    onClick={() => handleRemove(entry.bookId, entry.completedAt)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    title="Remove from history"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
