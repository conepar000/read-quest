import { supabase } from "@/integrations/supabase/client";

/**
 * Triggers server-side achievement evaluation. The edge function validates
 * eligibility from reading_history (server-trusted data) and inserts any newly
 * earned achievements via a SECURITY DEFINER function. The client cannot
 * self-grant badges — INSERT/DELETE on user_achievements is blocked by RLS.
 */
export async function checkAndUnlockAchievements(
  _userId: string,
  _lqScore: number
): Promise<string[]> {
  const { data, error } = await supabase.functions.invoke("grant-achievements", {
    body: {},
  });

  if (error) {
    console.error("grant-achievements failed", error);
    return [];
  }

  return (data?.granted ?? []) as string[];
}
