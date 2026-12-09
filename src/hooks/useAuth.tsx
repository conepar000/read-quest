import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { isGuestMode, setGuestMode } from "@/lib/guest-mode";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  startGuest: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  isGuest: false,
  startGuest: () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [guest, setGuest] = useState(isGuestMode);

  useEffect(() => {
    let active = true;
    let authEventReceived = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        authEventReceived = true;
        if (session) {
          setGuestMode(false);
          setGuest(false);
        }
        setSession(session);
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active || authEventReceived) return;
      if (session) {
        setGuestMode(false);
        setGuest(false);
      }
      setSession(session);
      setLoading(false);
    }).catch(() => {
      if (active && !authEventReceived) setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    if (guest && !session) {
      setGuestMode(false);
      setGuest(false);
      return;
    }
    await supabase.auth.signOut();
  };

  const startGuest = () => {
    if (session) return;
    setGuestMode(true);
    setGuest(true);
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signOut, isGuest: guest && !session, startGuest }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
