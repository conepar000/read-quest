-- Run against the catalog after its rating update.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.books
    WHERE id = '60f14e55-45de-478a-949a-2b46ccc42022'
      AND title = 'Charlotte''s Web'
      AND difficulty_score = 1.5
      AND lexical_density = 14
      AND syntactic_complexity = 12
      AND abstractness = 15
  ) THEN
    RAISE EXCEPTION 'Charlotte''s Web must have difficulty 1.5 and matching difficulty factors';
  END IF;
END;
$$;