"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getBrowserSessionSnapshot,
} from "@/lib/auth/client";
import {
  buildAuthSnapshotFromSession,
  buildAuthSnapshotFromAccessToken,
  EMPTY_AUTH_SNAPSHOT,
  type AuthSnapshot,
} from "@/lib/auth/shared";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const AuthSessionContext = createContext<AuthSnapshot>(EMPTY_AUTH_SNAPSHOT);

export function AuthSessionProvider({
  children,
  initialAuthSnapshot,
}: {
  children: ReactNode;
  initialAuthSnapshot: AuthSnapshot;
}) {
  const [authSnapshot, setAuthSnapshot] = useState(initialAuthSnapshot);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      return;
    }

    void getBrowserSessionSnapshot(client).then(setAuthSnapshot);

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      setAuthSnapshot(buildAuthSnapshotFromAccessToken(session?.access_token));
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  return <AuthSessionContext.Provider value={authSnapshot}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  return useContext(AuthSessionContext);
}
