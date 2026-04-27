-- 1. Add added_by column
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS added_by uuid NULL;

CREATE INDEX IF NOT EXISTS idx_books_added_by ON public.books(added_by);

-- 2. Replace SELECT policy: public books OR own user-added books
DROP POLICY IF EXISTS "Books are publicly readable" ON public.books;

CREATE POLICY "Public and own books are readable"
ON public.books
FOR SELECT
TO anon, authenticated
USING (
  added_by IS NULL
  OR added_by = auth.uid()
);

-- 3. INSERT: authenticated users may insert books they own
CREATE POLICY "Users can insert own books"
ON public.books
FOR INSERT
TO authenticated
WITH CHECK (added_by = auth.uid());

-- 4. DELETE: users may delete only their own added books
CREATE POLICY "Users can delete own books"
ON public.books
FOR DELETE
TO authenticated
USING (added_by = auth.uid());

-- 5. Update reading-history integrity trigger to bypass LQ-gate for user-added books
CREATE OR REPLACE FUNCTION public.enforce_reading_history_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_book RECORD;
  v_current_lq integer;
  v_required_lq integer;
BEGIN
  SELECT difficulty_score, page_count, added_by INTO v_book
  FROM public.books WHERE id = NEW.book_id;

  IF v_book IS NULL THEN
    RAISE EXCEPTION 'Book not found';
  END IF;

  SELECT lq_score INTO v_current_lq
  FROM public.profiles WHERE id = NEW.user_id;

  IF v_current_lq IS NULL THEN
    v_current_lq := 100;
  END IF;

  -- Skip the LQ-gate for user-added books (self-rated / AI-suggested)
  IF v_book.added_by IS NULL THEN
    v_required_lq := public.required_lq_for_difficulty(v_book.difficulty_score);
    IF v_current_lq < v_required_lq THEN
      RAISE EXCEPTION 'Book is locked. Required LQ: %, current LQ: %', v_required_lq, v_current_lq;
    END IF;
  END IF;

  -- Server-calculated gain regardless
  NEW.lq_gained := public.calculate_lq_gain(v_current_lq, v_book.difficulty_score, v_book.page_count);

  RETURN NEW;
END;
$function$;

-- Make sure trigger is attached (idempotent)
DROP TRIGGER IF EXISTS reading_history_integrity_trigger ON public.reading_history;
CREATE TRIGGER reading_history_integrity_trigger
BEFORE INSERT ON public.reading_history
FOR EACH ROW
EXECUTE FUNCTION public.enforce_reading_history_integrity();

-- Make sure profile LQ recalc trigger is attached
DROP TRIGGER IF EXISTS reading_history_recalc_trigger ON public.reading_history;
CREATE TRIGGER reading_history_recalc_trigger
AFTER INSERT OR DELETE ON public.reading_history
FOR EACH ROW
EXECUTE FUNCTION public.recalculate_profile_lq();