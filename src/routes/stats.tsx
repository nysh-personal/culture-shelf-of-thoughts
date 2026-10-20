import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { SiteHeader } from "@/components/site-header";
import { Stars } from "@/components/stars";
import { useShelf } from "@/lib/shelf";
import { MEDIA_TYPES, type Item } from "@/lib/media";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/stats")({
  head: () => ({
    meta: [
      { title: "Stats & year in review — Shelf" },
      { name: "description", content: "Charts of everything you finished reading, watching and listening to." },
      { property: "og:title", content: "Stats & year in review — Shelf" },
      { property: "og:description", content: "Charts of everything you finished reading, watching and listening to." },
    ],
  }),
  component: StatsPage,
});

function finishedDate(i: Item): Date | null {
  if (i.finishedAt) return new Date(i.finishedAt);
  if (i.status === "done") return new Date(i.updatedAt);
  return null;
}

function StatsPage() {
  const { items, loading } = useShelf();

  const data = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();

    const months = Array.from({ length: 12 }, (_, k) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (11 - k), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString("en", { month: "short" }), count: 0 };
    });
    const yearFinished: Item[] = [];
    for (const i of items) {
      const d = finishedDate(i);
      if (!d) continue;
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.count++;
      if (d.getFullYear() === year) yearFinished.push(i);
    }

    const byType = MEDIA_TYPES.map((m) => {
      const list = items.filter((i) => i.type === m.id);
      const rated = list.filter((i) => i.rating > 0);
      const singular: Record<string, string> = {
        book: "Book", essay: "Essay", movie: "Movie", "tv-show": "TV Show",
        documentary: "Documentary", music: "Music", podcast: "Podcast",
      };
      return {
        id: m.id,
        label: singular[m.id] ?? m.label,
        total: list.length,
        finished: list.filter((i) => i.status === "done").length,
        avg: rated.length ? rated.reduce((a, b) => a + b.rating, 0) / rated.length : 0,
      };
    });

    const ratedAll = items.filter((i) => i.rating > 0);
    const top = [...yearFinished].sort((a, b) => b.rating - a.rating || b.updatedAt - a.updatedAt).slice(0, 6);

    return {
      months,
      maxMonth: Math.max(1, ...months.map((m) => m.count)),
      byType,
      yearCount: yearFinished.length,
      yearAvg: (() => {
        const r = yearFinished.filter((i) => i.rating > 0);
        return r.length ? r.reduce((a, b) => a + b.rating, 0) / r.length : 0;
      })(),
      total: items.length,
      avgAll: ratedAll.length ? ratedAll.reduce((a, b) => a + b.rating, 0) / ratedAll.length : 0,
      top,
      year,
    };
  }, [items]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Your year on Shelf</p>
        <h1 className="mt-2 font-display text-5xl font-extrabold tracking-tight">{data.year} in review</h1>

        {loading ? (
          <p className="mt-10 text-muted-foreground">Loading your shelf…</p>
        ) : items.length === 0 ? (
          <p className="mt-10 text-muted-foreground">Add some entries and your charts will appear here.</p>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <Card value={String(data.yearCount)} label={`finished in ${data.year}`} />
              <Card value={String(data.total)} label="entries on your shelf" />
              <Card value={data.avgAll ? data.avgAll.toFixed(1) : "–"} label="average rating" />
            </div>

            <section className="mt-12">
              <h2 className="font-display text-2xl font-bold">Finished per month</h2>
              <p className="mt-1 text-sm text-muted-foreground">Last 12 months, all media types.</p>
              <div className="mt-6 flex h-40 items-end gap-2">
                {data.months.map((m) => (
                  <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t bg-primary transition-all"
                        style={{ height: `${Math.max(m.count > 0 ? 8 : 0, (m.count / data.maxMonth) * 100)}%` }}
                        title={`${m.count} finished`}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{m.label}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-12">
              <h2 className="font-display text-2xl font-bold">By type</h2>
              <div className="mt-6 overflow-hidden rounded-lg border">
                {data.byType.map((t, idx) => (
                  <div
                    key={t.id}
                    className={cn("flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 text-sm", idx > 0 && "border-t border-border")}
                  >
                    <span className="w-28 font-medium">{t.label}</span>
                    <span className="text-muted-foreground">{t.finished} finished · {t.total} total</span>
                    <span className="ml-auto flex items-center gap-2 text-muted-foreground">
                      avg <Stars value={Math.round(t.avg)} size={13} /> {t.avg ? t.avg.toFixed(1) : "–"}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {data.top.length > 0 && (
              <section className="mt-12">
                <h2 className="font-display text-2xl font-bold">Top rated in {data.year}</h2>
                <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-6">
                  {data.top.map((i) => (
                    <div key={i.id}>
                      <div className="aspect-[2/3] overflow-hidden rounded-md border bg-muted">
                        {i.image ? (
                          <img src={i.image} alt={i.title} className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-full items-center justify-center p-2 text-center font-display text-sm text-muted-foreground">
                            {i.title}
                          </div>
                        )}
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm font-medium leading-tight">{i.title}</p>
                      <div className="mt-1"><Stars value={i.rating} size={12} /></div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <p className="mt-12 text-sm text-muted-foreground">
              You rated {data.yearAvg ? `${data.yearAvg.toFixed(1)}★ on average` : "nothing yet"} across what you finished in {data.year}.
            </p>
          </>
        )}
      </main>
    </div>
  );
}

function Card({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border bg-card p-6">
      <p className="font-display text-4xl font-extrabold">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
