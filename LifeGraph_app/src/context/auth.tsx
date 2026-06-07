import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { fetchUserStatus } from "@/lib/api";
import { ensureUserProfile } from "@/lib/ensureUserProfile";
import { registerForPushNotifications } from "@/lib/notifications";
import { supabase } from "@/lib/supabase";

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  suspended: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  suspended: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [suspended, setSuspended] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Backfill profile + suspension check whenever the user changes.
  useEffect(() => {
    if (!user) {
      setSuspended(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        await ensureUserProfile(user);
      } catch (e) {
        console.log("ensureUserProfile failed", e);
      }
      const status = await fetchUserStatus();
      if (!cancelled && status?.suspended) {
        setSuspended(true);
        await supabase.auth.signOut();
        return;
      }
      // Best-effort push registration; persist the token if a table exists.
      try {
        const token = await registerForPushNotifications();
        if (token && !cancelled) {
          await supabase
            .from("push_tokens")
            .upsert(
              { user_id: user.id, token, platform: "expo" },
              { onConflict: "token" }
            );
        }
      } catch {
        // ignore if the push_tokens table is not provisioned
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      suspended,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [user, session, loading, suspended]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
