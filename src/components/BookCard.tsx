import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { getDifficultyColor } from "@/lib/lq-engine";
import type { Tables } from "@/integrations/supabase/types";

interface BookCardProps {
  book: Tables<"books">;
  index?: number;
}

function DifficultyBar({ score }: { score: number }) {
  const color = getDifficultyColor(score);
  const percentage = (score / 10) * 100;

  return (
    <div className="flex items-center gap-2">
      <div className="relative h-1.5 flex-1 rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      <span className="font-mono text-xs shrink-0" style={{ color }}>
        {score}
      </span>
    </div>
  );
}

export default function BookCard({ book, index = 0 }: BookCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <Link
        to={`/book/${book.id}`}
        className="group block rounded-2xl bg-card p-5 shadow-depth transition-all hover:shadow-glow hover:-translate-y-0.5"
      >
        <div className="flex gap-4">
          {/* Cover */}
          {book.cover_url && (
            <img
              src={book.cover_url}
              alt={`${book.title} cover`}
              className="w-12 h-[72px] rounded-lg object-cover shrink-0 bg-secondary"
              loading="lazy"
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                  {book.title}
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">{book.author}</p>
              </div>
              <Badge variant="secondary" className="shrink-0 text-xs">
                {book.genre}
              </Badge>
            </div>

            <div className="mt-3">
              <DifficultyBar score={Number(book.difficulty_score)} />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
