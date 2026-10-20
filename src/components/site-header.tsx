import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { signOut, useSession } from "@/lib/session";

export function SiteHeader() {
  const { userId, email, loading } = useSession();
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="flex items-center gap-6">
          <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
            Shelf
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link
              to="/"
              className="text-muted-foreground hover:text-foreground"
              activeProps={{ className: "font-semibold text-foreground" }}
            >
              Shelf
            </Link>
            <Link
              to="/stats"
              className="text-muted-foreground hover:text-foreground"
              activeProps={{ className: "font-semibold text-foreground" }}
            >
              Stats
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {loading ? null : userId ? (
            <>
              <span className="hidden text-sm text-muted-foreground sm:block">{email}</span>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth" search={{ redirect: undefined }}>Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
