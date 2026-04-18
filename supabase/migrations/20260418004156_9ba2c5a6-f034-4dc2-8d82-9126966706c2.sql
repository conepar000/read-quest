-- Remove client-side write access to user_achievements
DROP POLICY IF EXISTS "Users can insert own achievements" ON public.user_achievements;
DROP POLICY IF EXISTS "Users can delete own achievements" ON public.user_achievements;

-- Server-side function that validates eligibility from reading_history and awards badges
CREATE OR REPLACE FUNCTION public.grant_eligible_achievements(_user_id uuid)
RETURNS TABLE(achievement_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_books integer;
  v_easy_count integer;
  v_med_count integer;
  v_has_hard boolean;
  v_has_extreme boolean;
  v_genre_count integer;
  v_lq integer;
  v_eligible text[];
  v_existing text[];
  v_to_grant text[];
  v_id text;
BEGIN
  -- Only the authenticated user themselves may trigger their grant check
  IF auth.uid() IS NULL OR auth.uid() <> _user_id THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Aggregate stats from trusted server-side data
  SELECT COUNT(*),
         COUNT(*) FILTER (WHERE b.difficulty_score <= 3),
         COUNT(*) FILTER (WHERE b.difficulty_score > 3 AND b.difficulty_score <= 6),
         BOOL_OR(b.difficulty_score >= 7),
         BOOL_OR(b.difficulty_score >= 9)
    INTO v_total_books, v_easy_count, v_med_count, v_has_hard, v_has_extreme
  FROM public.reading_history rh
  JOIN public.books b ON b.id = rh.book_id
  WHERE rh.user_id = _user_id;

  SELECT COUNT(DISTINCT b.genre) INTO v_genre_count
  FROM public.reading_history rh
  JOIN public.books b ON b.id = rh.book_id
  WHERE rh.user_id = _user_id;

  SELECT lq_score INTO v_lq FROM public.profiles WHERE id = _user_id;
  v_lq := COALESCE(v_lq, 100);

  v_eligible := ARRAY[]::text[];

  IF v_total_books >= 1 THEN v_eligible := array_append(v_eligible, 'first_book'); END IF;
  IF v_total_books >= 5 THEN v_eligible := array_append(v_eligible, 'five_books'); END IF;
  IF v_total_books >= 10 THEN v_eligible := array_append(v_eligible, 'ten_books'); END IF;
  IF v_total_books >= 20 THEN v_eligible := array_append(v_eligible, 'twenty_books'); END IF;

  IF v_easy_count >= 3 THEN v_eligible := array_append(v_eligible, 'easy_master'); END IF;
  IF v_med_count >= 3 THEN v_eligible := array_append(v_eligible, 'medium_slayer'); END IF;
  IF v_has_hard THEN v_eligible := array_append(v_eligible, 'hard_conqueror'); END IF;
  IF v_has_extreme THEN v_eligible := array_append(v_eligible, 'extreme_survivor'); END IF;

  IF v_genre_count >= 3 THEN v_eligible := array_append(v_eligible, 'genre_explorer'); END IF;
  IF v_genre_count >= 5 THEN v_eligible := array_append(v_eligible, 'genre_master'); END IF;

  IF v_lq >= 200 THEN v_eligible := array_append(v_eligible, 'lq_200'); END IF;
  IF v_lq >= 500 THEN v_eligible := array_append(v_eligible, 'lq_500'); END IF;
  IF v_lq >= 1000 THEN v_eligible := array_append(v_eligible, 'lq_1000'); END IF;

  -- Rank-based achievements (mirror client thresholds: Bookworm 250, Scholar 750, Titan 2000)
  IF v_lq >= 250 THEN v_eligible := array_append(v_eligible, 'bookworm_rank'); END IF;
  IF v_lq >= 750 THEN v_eligible := array_append(v_eligible, 'scholar_rank'); END IF;
  IF v_lq >= 2000 THEN v_eligible := array_append(v_eligible, 'titan_rank'); END IF;

  -- Filter to known achievements only
  SELECT ARRAY(
    SELECT a.id FROM public.achievements a WHERE a.id = ANY(v_eligible)
  ) INTO v_eligible;

  -- Skip already-unlocked
  SELECT ARRAY(
    SELECT ua.achievement_id FROM public.user_achievements ua WHERE ua.user_id = _user_id
  ) INTO v_existing;

  v_to_grant := ARRAY(SELECT unnest(v_eligible) EXCEPT SELECT unnest(v_existing));

  IF array_length(v_to_grant, 1) IS NOT NULL THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    SELECT _user_id, x FROM unnest(v_to_grant) AS x;
  END IF;

  RETURN QUERY SELECT unnest(v_to_grant);
END;
$$;

REVOKE ALL ON FUNCTION public.grant_eligible_achievements(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grant_eligible_achievements(uuid) TO authenticated;