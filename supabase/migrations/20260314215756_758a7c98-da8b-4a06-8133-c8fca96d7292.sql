
-- Create books table
CREATE TABLE public.books (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  synopsis TEXT,
  cover_url TEXT,
  genre TEXT NOT NULL,
  difficulty_score INTEGER NOT NULL CHECK (difficulty_score >= 1 AND difficulty_score <= 10),
  lexical_density NUMERIC(4,2) NOT NULL CHECK (lexical_density >= 0 AND lexical_density <= 100),
  syntactic_complexity NUMERIC(4,2) NOT NULL CHECK (syntactic_complexity >= 0 AND syntactic_complexity <= 100),
  abstractness NUMERIC(4,2) NOT NULL CHECK (abstractness >= 0 AND abstractness <= 100),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "Books are publicly readable"
  ON public.books
  FOR SELECT
  TO anon, authenticated
  USING (true);
