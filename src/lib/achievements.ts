import { supabase } from "@/integrations/supabase/client";
import { getRank } from "./lq-engine";

export async function checkAndUnlockAchievements(userId: string, lqScore: number) {
  // Fetch existing unlocked
  const { data: existing } = await supabase
    .from("user_achievements")
    .select("achievement_id")
    .eq("user_id", userId);
  const unlocked = new Set((existing || []).map((a: any) => a.achievement_id));

  // Fetch reading history for context
  const { data: history } = await supabase
    .from("reading_history")
    .select("book_id, lq_gained, books(difficulty_score, genre)")
    .eq("user_id", userId);

  const books = (history || []) as any[];
  const totalBooks = books.length;
  const genres = new Set(books.map((b: any) => b.books?.genre).filter(Boolean));
  const rank = getRank(lqScore);

  const toUnlock: string[] = [];

  // Milestone checks
  if (totalBooks >= 1 && !unlocked.has("first_book")) toUnlock.push("first_book");
  if (totalBooks >= 5 && !unlocked.has("five_books")) toUnlock.push("five_books");
  if (totalBooks >= 10 && !unlocked.has("ten_books")) toUnlock.push("ten_books");
  if (totalBooks >= 20 && !unlocked.has("twenty_books")) toUnlock.push("twenty_books");

  // Difficulty checks
  const easyCount = books.filter((b: any) => Number(b.books?.difficulty_score) <= 3).length;
  const medCount = books.filter((b: any) => {
    const d = Number(b.books?.difficulty_score);
    return d > 3 && d <= 6;
  }).length;
  const hasHard = books.some((b: any) => Number(b.books?.difficulty_score) >= 7);
  const hasExtreme = books.some((b: any) => Number(b.books?.difficulty_score) >= 9);

  if (easyCount >= 3 && !unlocked.has("easy_master")) toUnlock.push("easy_master");
  if (medCount >= 3 && !unlocked.has("medium_slayer")) toUnlock.push("medium_slayer");
  if (hasHard && !unlocked.has("hard_conqueror")) toUnlock.push("hard_conqueror");
  if (hasExtreme && !unlocked.has("extreme_survivor")) toUnlock.push("extreme_survivor");

  // Rank checks
  if (rank.title === "Bookworm" && !unlocked.has("bookworm_rank")) toUnlock.push("bookworm_rank");
  if (rank.title === "Literary Scholar" && !unlocked.has("scholar_rank")) toUnlock.push("scholar_rank");
  if (rank.title === "Literary Titan" && !unlocked.has("titan_rank")) toUnlock.push("titan_rank");

  // Genre checks
  if (genres.size >= 3 && !unlocked.has("genre_explorer")) toUnlock.push("genre_explorer");
  if (genres.size >= 5 && !unlocked.has("genre_master")) toUnlock.push("genre_master");

  // LQ checks
  if (lqScore >= 200 && !unlocked.has("lq_200")) toUnlock.push("lq_200");
  if (lqScore >= 500 && !unlocked.has("lq_500")) toUnlock.push("lq_500");
  if (lqScore >= 1000 && !unlocked.has("lq_1000")) toUnlock.push("lq_1000");

  // Insert new achievements
  if (toUnlock.length > 0) {
    await supabase.from("user_achievements").insert(
      toUnlock.map(id => ({ user_id: userId, achievement_id: id }))
    );
  }

  return toUnlock;
}
