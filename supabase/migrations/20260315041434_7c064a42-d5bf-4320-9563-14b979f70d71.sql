
-- Change difficulty_score from integer to numeric(3,1) for tenths precision
ALTER TABLE public.books ALTER COLUMN difficulty_score TYPE numeric(3,1) USING difficulty_score::numeric(3,1);

-- Add page_count column
ALTER TABLE public.books ADD COLUMN page_count integer;
