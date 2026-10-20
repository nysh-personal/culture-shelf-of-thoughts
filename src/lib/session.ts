import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SessionState {
  userId: string | null;
  email: string | null;
  loading: boolean;
}

let state: SessionState = { userId: null, email: null, loading: true };
const listeners = new Set<() => void>();
let started = false;

function emit() {
  console.log("[session] emit, listeners:", listeners.size);
  for (const l of listeners) l();
}

function setState(patch: Partial<SessionState>) {
  state = { ...state, ...patch };
  emit();
}

/** Starts auth listeners once. Call from useEffect; safe to call repeatedly. */
export function initSession() {
  if (started || typeof window === "undefined") return;
  started = true;
  console.log("[session] initSession start");
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
      setState({
        userId: session?.user.id ?? null,
        email: session?.user.email ?? null,
        loading: false,
      });
    }
  });
  void supabase.auth
    .getSession()
    .then(({ data }) => {
      console.log("[session] getSession resolved, hasSession:", !!data.session);
      setState({
        userId: data.session?.user.id ?? null,
        email: data.session?.user.email ?? null,
        loading: false,
      });
    })
    .catch((e) => console.error("[session] getSession failed:", e));
}

const serverSnapshot: SessionState = { userId: null, email: null, loading: true };

export function useSession(): SessionState {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => serverSnapshot,
  );
  useEffect(() => {
    initSession();
  }, []);
  console.log("[session] useSession render, loading:", s.loading, "userId:", s.userId);
  return s;
}

export async function signOut() {
  await supabase.auth.signOut();
}
