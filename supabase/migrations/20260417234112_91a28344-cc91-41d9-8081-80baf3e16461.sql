-- Server-side LQ gain calculation (mirrors client lq-engine.ts)
CREATE OR REPLACE FUNCTION public.calculate_lq_gain(
  current_lq integer,
  book_difficulty numeric,
  page_count integer
) RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  book_lq numeric;
  k_factor numeric := 64;
  expected numeric;
  gain numeric;
  exponent numeric;
  length_bonus numeric;
BEGIN
  book_lq := book_difficulty * 100;
  expected := 1.0 / (1.0 + power(10.0, (book_lq - current_lq) / 300.0));
  gain := k_factor * (1.0 - expected);

  IF book_difficulty >= 7 THEN
    exponent := 1 + (book_difficulty - 7) * 0.6;
    gain := gain * power(1.5, exponent);
  END IF;

  IF book_difficulty >= 9 THEN
    gain := gain * (1 + (book_difficulty - 9) * 2);
  END IF;

  IF page_count IS NOT NULL AND page_count > 300 THEN
    length_bonus := LEAST(2.0, 1 + (page_count - 300)::numeric / 600.0);
    gain := gain * length_bonus;
  END IF;

  RETURN GREATEST(3, ROUND(gain)::integer);
END;
$$;

-- Required LQ to unlock a book at a given difficulty
CREATE OR REPLACE FUNCTION public.required_lq_for_difficulty(difficulty numeric)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN difficulty <= 4 THEN 0
    WHEN difficulty <= 6 THEN 75
    WHEN difficulty <= 7.5 THEN 200
    WHEN difficulty <= 8.5 THEN 350
    ELSE 500
  END;
$$;

-- BEFORE INSERT trigger: enforce unlock + overwrite lq_gained server-side
CREATE OR REPLACE FUNCTION public.enforce_reading_history_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book RECORD;
  v_current_lq integer;
  v_required_lq integer;
BEGIN
  SELECT difficulty_score, page_count INTO v_book
  FROM public.books WHERE id = NEW.book_id;

  IF v_book IS NULL THEN
    RAISE EXCEPTION 'Book not found';
  END IF;

  SELECT lq_score INTO v_current_lq
  FROM public.profiles WHERE id = NEW.user_id;

  IF v_current_lq IS NULL THEN
    v_current_lq := 100;
  END IF;

  v_required_lq := public.required_lq_for_difficulty(v_book.difficulty_score);
  IF v_current_lq < v_required_lq THEN
    RAISE EXCEPTION 'Book is locked. Required LQ: %, current LQ: %', v_required_lq, v_current_lq;
  END IF;

  -- Overwrite any client-supplied value with server-calculated gain
  NEW.lq_gained := public.calculate_lq_gain(v_current_lq, v_book.difficulty_score, v_book.page_count);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_reading_history_integrity ON public.reading_history;
CREATE TRIGGER trg_enforce_reading_history_integrity
BEFORE INSERT ON public.reading_history
FOR EACH ROW
EXECUTE FUNCTION public.enforce_reading_history_integrity();

-- AFTER INSERT/DELETE trigger: recompute profile lq_score from sum of history
CREATE OR REPLACE FUNCTION public.recalculate_profile_lq()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_total integer;
BEGIN
  v_user_id := COALESCE(NEW.user_id, OLD.user_id);

  SELECT COALESCE(SUM(lq_gained), 0) + 100 INTO v_total
  FROM public.reading_history
  WHERE user_id = v_user_id;

  UPDATE public.profiles SET lq_score = GREATEST(0, v_total) WHERE id = v_user_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_recalculate_profile_lq_ins ON public.reading_history;
CREATE TRIGGER trg_recalculate_profile_lq_ins
AFTER INSERT ON public.reading_history
FOR EACH ROW
EXECUTE FUNCTION public.recalculate_profile_lq();

DROP TRIGGER IF EXISTS trg_recalculate_profile_lq_del ON public.reading_history;
CREATE TRIGGER trg_recalculate_profile_lq_del
AFTER DELETE ON public.reading_history
FOR EACH ROW
EXECUTE FUNCTION public.recalculate_profile_lq();

-- Block direct manipulation of profiles.lq_score by clients
REVOKE UPDATE (lq_score) ON public.profiles FROM authenticated, anon;