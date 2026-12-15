"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

/**
 * Minimal client-side session context (replaces next-auth/react's
 * SessionProvider). Reads /api/auth/session once on mount — that endpoint is
 * a pure cookie-JWT verify, so it's fast and always returns clean JSON.
 */

export type SessionUser = {
  id: string;
  name?: string | null;
  nationalId?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: "MEMBER" | "ADMIN" | string;
};

type SessionContextValue = {
  data: { user?: SessionUser | null } | null;
  status: "loading" | "authenticated" | "unauthenticated";
};

const SessionContext = createContext<SessionContextValue>({
  data: null,
  status: "loading",
});

export default function Providers({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<SessionContextValue>({
    data: null,
    status: "loading",
  });

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session")
      .then(async (res) => {
        // Safe parse — an HTML error page degrades to logged-out, not a crash.
        const text = await res.text();
        let data: { user?: SessionUser | null } | null = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch {
          data = null;
        }
        if (!alive) return;
        const user = data?.user ?? null;
        setValue({
          data: user ? { user } : { user: null },
          status: user ? "authenticated" : "unauthenticated",
        });
      })
      .catch(() => {
        if (alive) setValue({ data: { user: null }, status: "unauthenticated" });
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
