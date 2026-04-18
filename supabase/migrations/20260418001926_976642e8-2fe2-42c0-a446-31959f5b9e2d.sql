-- Ensure only the owning user can insert or delete their achievement rows
DROP POLICY IF EXISTS "Users can insert own achievements" ON public.user_achievements;
DROP POLICY IF EXISTS "Users can delete own achievements" ON public.user_achievements;

CREATE POLICY "Users can insert own achievements"
ON public.user_achievements
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own achievements"
ON public.user_achievements
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);