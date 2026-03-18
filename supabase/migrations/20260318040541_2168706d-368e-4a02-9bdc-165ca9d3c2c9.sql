
-- Profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Reader',
  lq_score integer NOT NULL DEFAULT 100,
  onboarding_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', 'Reader'));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Reading history table
CREATE TABLE public.reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  lq_gained integer NOT NULL DEFAULT 0,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, book_id, completed_at)
);

ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own history" ON public.reading_history
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own history" ON public.reading_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own history" ON public.reading_history
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Wishlist table
CREATE TABLE public.wishlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, book_id)
);

ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own wishlist" ON public.wishlist
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own wishlist" ON public.wishlist
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own wishlist" ON public.wishlist
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Reading queue table
CREATE TABLE public.reading_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, book_id)
);

ALTER TABLE public.reading_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own queue" ON public.reading_queue
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own queue" ON public.reading_queue
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own queue" ON public.reading_queue
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Achievements table
CREATE TABLE public.achievements (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  emoji text NOT NULL,
  category text NOT NULL DEFAULT 'milestone'
);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Achievements are public" ON public.achievements
  FOR SELECT USING (true);

-- User achievements (unlocked badges)
CREATE TABLE public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own achievements" ON public.user_achievements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements" ON public.user_achievements
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Seed achievements
INSERT INTO public.achievements (id, title, description, emoji, category) VALUES
  ('first_book', 'First Steps', 'Complete your first book', '👶', 'milestone'),
  ('five_books', 'Getting Serious', 'Complete 5 books', '📚', 'milestone'),
  ('ten_books', 'Dedicated Reader', 'Complete 10 books', '🔟', 'milestone'),
  ('twenty_books', 'Voracious Reader', 'Complete 20 books', '🏅', 'milestone'),
  ('easy_master', 'Warm Up Complete', 'Complete 3 easy books (difficulty ≤ 3)', '🌱', 'difficulty'),
  ('medium_slayer', 'Rising Challenger', 'Complete 3 moderate books (difficulty 4-6)', '⚔️', 'difficulty'),
  ('hard_conqueror', 'Brain Crusher', 'Complete a hard book (difficulty 7+)', '🧠', 'difficulty'),
  ('extreme_survivor', 'Literary Titan', 'Complete an extreme book (difficulty 9+)', '👑', 'difficulty'),
  ('bookworm_rank', 'Bookworm Status', 'Reach the Bookworm rank', '🐛', 'rank'),
  ('scholar_rank', 'Scholar Status', 'Reach the Literary Scholar rank', '🎓', 'rank'),
  ('titan_rank', 'Titan Status', 'Reach the Literary Titan rank', '🏆', 'rank'),
  ('genre_explorer', 'Genre Explorer', 'Read books from 3 different genres', '🌍', 'variety'),
  ('genre_master', 'Genre Master', 'Read books from 5 different genres', '🗺️', 'variety'),
  ('lq_200', 'Rising Star', 'Reach 200 LQ', '⭐', 'lq'),
  ('lq_500', 'Intellectual', 'Reach 500 LQ', '💡', 'lq'),
  ('lq_1000', 'Legendary Mind', 'Reach 1000 LQ', '🧬', 'lq');
