-- Remove the user-side INSERT policy on user_achievements to prevent self-granting
DROP POLICY IF EXISTS "Users can insert own achievements" ON public.user_achievements;