import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Shelf" },
      { name: "description", content: "Choose a new password for your Shelf account." },
      { property: "og:title", content: "Set a new password — Shelf" },
      { property: "og:description", content: "Choose a new password for your Shelf account." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-display text-4xl font-bold">Set a new password</h1>
        <p className="mt-2 text-muted-foreground">Choose a new password for your account.</p>
        <div className="mt-8 space-y-3">
          <Input
            type="password"
            placeholder="New password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && password && submit()}
          />
          <Button className="w-full" disabled={busy || !password} onClick={submit}>
            {busy && <Loader2 className="animate-spin" />} Save password
          </Button>
        </div>
      </div>
    </div>
  );
}
