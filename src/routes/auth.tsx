import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Shelf" },
      { name: "description", content: "Sign in to sync your reading, watching and listening log across devices." },
      { property: "og:title", content: "Sign in — Shelf" },
      { property: "og:description", content: "Sync your reading, watching and listening log across devices." },
    ],
  }),
  component: AuthPage,
});

function safeDest(redirect: string | undefined) {
  if (!redirect) return "/";
  try {
    const u = new URL(redirect, window.location.origin);
    return u.origin === window.location.origin ? u.pathname + u.search : "/";
  } catch {
    return "/";
  }
}

function AuthPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [awaitConfirm, setAwaitConfirm] = useState(false);

  const dest = () => safeDest(redirect);
  const done = () => navigate({ to: dest(), replace: true });

  const signIn = async () => {
    setBusy("password");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    done();
  };

  const signUp = async () => {
    setBusy("password");
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) {
      setAwaitConfirm(true);
      return;
    }
    done();
  };

  const forgot = async () => {
    setBusy("password");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/reset-password",
    });
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Reset link sent — check your email");
    setMode("signin");
  };

  const oauth = async (provider: "google" | "lovable") => {
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    setBusy(null);
    if (result.error) {
      toast.error(result.error.message ?? "Sign-in failed");
      return;
    }
    if (result.redirected) {
      return;
    }
    done();
  };

  if (awaitConfirm) {
    return (
      <Center>
        <Mail className="mx-auto text-accent" size={40} />
        <h1 className="mt-4 font-display text-3xl font-bold">Check your email</h1>
        <p className="mt-2 text-muted-foreground">
          We sent a confirmation link to {email}. Click it to activate your account, then sign in.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setAwaitConfirm(false)}>
          Back to sign in
        </Button>
      </Center>
    );
  }

  return (
    <Center>
      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Read · Watch · Listen</p>
      <h1 className="mt-2 font-display text-4xl font-bold">
        {mode === "signup" ? "Create your Shelf" : mode === "forgot" ? "Reset password" : "Welcome back"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {mode === "forgot"
          ? "Enter your email and we'll send you a reset link."
          : "Sign in to sync your shelf across all your devices."}
      </p>

      <div className="mt-8 w-full space-y-3">
        <Input
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {mode !== "forgot" && (
          <Input
            type="password"
            placeholder="Password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (mode === "signup" ? signUp() : signIn())}
          />
        )}
        <Button
          className="w-full"
          disabled={busy !== null || !email.trim() || (mode !== "forgot" && !password)}
          onClick={() => (mode === "signup" ? signUp() : mode === "forgot" ? forgot() : signIn())}
        >
          {busy === "password" && <Loader2 className="animate-spin" />}
          {mode === "signup" ? "Sign up" : mode === "forgot" ? "Send reset link" : "Sign in"}
        </Button>
      </div>

      <div className="mt-4 text-sm text-muted-foreground">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <button className="text-foreground underline underline-offset-2" onClick={() => setMode("signin")}>
              Sign in
            </button>
          </>
        ) : (
          <>
            New here?{" "}
            <button className="text-foreground underline underline-offset-2" onClick={() => setMode("signup")}>
              Create an account
            </button>
            {" · "}
            <button className="underline underline-offset-2" onClick={() => setMode("forgot")}>
              Forgot password?
            </button>
          </>
        )}
      </div>

      {mode !== "forgot" && (
        <>
          <div className="mt-8 flex w-full items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>
          <Button variant="outline" className="mt-4 w-full" disabled={busy !== null} onClick={() => oauth("google")}>
            {busy === "google" && <Loader2 className="animate-spin" />} Continue with Google
          </Button>
          <Button variant="outline" className="mt-2 w-full" disabled={busy !== null} onClick={() => oauth("lovable")}>
            {busy === "lovable" && <Loader2 className="animate-spin" />} Continue with Lovable
          </Button>
        </>
      )}
    </Center>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm text-center">{children}</div>
    </div>
  );
}
