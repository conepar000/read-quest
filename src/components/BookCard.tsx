import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import type { Tables } from "@/integrations/supabase/types";

interface BookCardProps {
  book: Tables<"books">;
  index?: number;
}

function DifficultyStars({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 10 }, (_, i) => (
        <div
          key={i}
          className={`h-1.5 w-3 rounded-full ${
            i < score ? "bg-primary" : "bg-secondary"
          }`}
        />
      ))}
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
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
              {book.title}
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">{book.author}</p>
          </div>
          <Badge variant="secondary" className="shrink-0 text-xs">
            {book.genre}
          </Badge>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <DifficultyStars score={book.difficulty_score} />
          <span className="font-mono text-xs text-muted-foreground">
            {book.difficulty_score}/10
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
