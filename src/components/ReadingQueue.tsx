import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QueueEntry } from "@/lib/local-profile";
import { removeFromQueue } from "@/lib/local-profile";

interface ReadingQueueProps {
  entries: QueueEntry[];
  onUpdate: () => void;
}

export default function ReadingQueue({ entries, onUpdate }: ReadingQueueProps) {
  if (entries.length === 0) return null;

  const handleRemove = (bookId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    removeFromQueue(bookId);
    onUpdate();
    window.dispatchEvent(new Event("lexis-profile-update"));
  };

  return (
    <div className="rounded-2xl bg-card shadow-depth overflow-hidden">
      <div className="p-5 border-b border-border/50 flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Currently Reading
        </h3>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{entries.length}</span>
      </div>
      <div className="divide-y divide-border/30">
        {entries.map((entry, i) => (
          <motion.div
            key={entry.bookId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.05 }}
          >
            <Link
              to={`/book/${entry.bookId}`}
              className="flex items-center gap-3 px-5 py-3 hover:bg-secondary/50 transition-colors"
            >
              {entry.bookCoverUrl && (
                <img
                  src={entry.bookCoverUrl}
                  alt=""
                  className="w-8 h-12 rounded object-cover bg-secondary shrink-0"
                  loading="lazy"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">{entry.bookTitle}</p>
                <p className="text-xs text-muted-foreground">{entry.bookAuthor}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={(e) => handleRemove(entry.bookId, e)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
