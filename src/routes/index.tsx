import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Star, Search, Trash2, ExternalLink, X, Loader2, Copy, Check } from "lucide-react";
import { copyReview } from "@/lib/share";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MEDIA_TYPES, STATUSES, useItems, linkLabel, type Item, type MediaType } from "@/lib/media";
import { searchMedia, type SearchResult } from "@/lib/search.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shelf — Read, Watch, Listen Tracker" },
      { name: "description", content: "Track books, essays, films, TV, documentaries, music and podcasts with ratings and notes." },
      { property: "og:title", content: "Shelf — Read, Watch, Listen Tracker" },
      { property: "og:description", content: "Your personal log of everything you read, watch and listen to." },
    ],
  }),
  component: Index,
});

const typeLabel = (t: MediaType) => MEDIA_TYPES.find((m) => m.id === t)!.label;

function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n === value ? 0 : n)}
          className={cn(!onChange && "cursor-default")}
          aria-label={`${n} stars`}
        >
          <Star size={size} className={n <= value ? "fill-star text-star" : "text-border"} />
        </button>
      ))}
    </div>
  );
}

function blank(type: MediaType): Item {
  return {
    id: crypto.randomUUID(),
    type,
    title: "",
    links: [],
    status: "want",
    rating: 0,
    thoughts: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function Index() {
  const { items, save, remove } = useItems();
  const [type, setType] = useState<MediaType | "all">("all");
  const [status, setStatus] = useState<string>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);

  const shown = useMemo(
    () =>
      items.filter(
        (i) =>
          (type === "all" || i.type === type) &&
          (status === "all" || i.status === status) &&
          (i.title + " " + (i.creator || "") + " " + i.thoughts).toLowerCase().includes(q.toLowerCase()),
      ),
    [items, type, status, q],
  );

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 py-10">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Read · Watch · Listen</p>
            <h1 className="mt-2 text-6xl font-extrabold tracking-tight">Shelf</h1>
            <p className="mt-2 text-muted-foreground">
              {items.length} entries · {items.filter((i) => i.status === "done").length} finished
            </p>
          </div>
          <Button size="lg" onClick={() => setEditing(blank(type === "all" ? "book" : type))}>
            <Plus /> Add entry
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <nav className="flex flex-wrap gap-2">
          {[{ id: "all", label: "Everything" }, ...MEDIA_TYPES].map((m) => (
            <button
              key={m.id}
              onClick={() => setType(m.id as any)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                type === m.id ? "border-foreground bg-foreground text-background" : "hover:bg-secondary",
              )}
            >
              {m.label}
              <span className="ml-1.5 opacity-60">
                {m.id === "all" ? items.length : items.filter((i) => i.type === m.id).length}
              </span>
            </button>
          ))}
        </nav>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search your shelf…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex gap-1 rounded-md bg-secondary p-1">
            {[{ id: "all", label: "All" }, ...STATUSES].map((s) => (
              <button
                key={s.id}
                onClick={() => setStatus(s.id)}
                className={cn("rounded px-3 py-1 text-sm", status === s.id ? "bg-card shadow-sm" : "text-muted-foreground")}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="py-24 text-center">
            <h2 className="text-3xl font-semibold">Nothing here yet</h2>
            <p className="mt-2 text-muted-foreground">Add a book, film, album or podcast to start your shelf.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((i) => (
              <button key={i.id} onClick={() => setEditing(i)} className="group text-left">
                <div className="aspect-[2/3] overflow-hidden rounded-md border bg-muted shadow-sm transition group-hover:-translate-y-1 group-hover:shadow-lg">
                  {i.image ? (
                    <img src={i.image} alt={i.title} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-center font-display text-xl text-muted-foreground">
                      {i.title}
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                  <span>{typeLabel(i.type)}</span>
                  <span className={cn(i.status === "done" && "text-accent", i.status === "progress" && "text-primary")}>
                    {STATUSES.find((s) => s.id === i.status)?.label}
                  </span>
                </div>
                <h3 className="mt-1 text-lg font-semibold leading-tight">{i.title}</h3>
                {i.creator && <p className="text-sm text-muted-foreground line-clamp-1">{i.creator}{i.year && ` · ${i.year}`}</p>}
                {i.rating > 0 && <div className="mt-1"><Stars value={i.rating} size={14} /></div>}
                {i.thoughts && <p className="mt-2 line-clamp-2 text-sm italic text-muted-foreground">"{i.thoughts}"</p>}
              </button>
            ))}
          </div>
        )}
      </main>

      {editing && (
        <Editor
          item={editing}
          isNew={!items.some((i) => i.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(it) => { save({ ...it, updatedAt: Date.now() }); setEditing(null); }}
          onDelete={() => { remove(editing.id); setEditing(null); }}
        />
      )}
    </div>
  );
}

function Editor({ item, isNew, onClose, onSave, onDelete }: {
  item: Item; isNew: boolean; onClose: () => void; onSave: (i: Item) => void; onDelete: () => void;
}) {
  const [it, setIt] = useState(item);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [newLink, setNewLink] = useState("");
  const [copied, setCopied] = useState(false);
  const set = (p: Partial<Item>) => setIt((x) => ({ ...x, ...p }));

  const doSearch = async () => {
    setLoading(true);
    try { setResults(await searchMedia({ data: { q: query, type: it.type } })); } finally { setLoading(false); }
  };
  const pick = (r: SearchResult) => {
    set({
      title: r.title, creator: r.creator, year: r.year, image: r.image || it.image,
      links: r.link && !it.links.includes(r.link) ? [...it.links, r.link] : it.links,
    });
    setResults([]);
  };
  const addLink = () => {
    const l = newLink.trim();
    if (!/^https?:\/\//.test(l)) return;
    set({ links: [...it.links, l] });
    setNewLink("");
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">{isNew ? "New entry" : it.title}</DialogTitle></DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {MEDIA_TYPES.map((m) => (
            <button key={m.id} onClick={() => set({ type: m.id })}
              className={cn("rounded-full border px-3 py-1 text-xs", it.type === m.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary")}>
              {m.label}
            </button>
          ))}
        </div>

        <div className="rounded-md bg-secondary p-3">
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Look it up</p>
          <div className="flex gap-2">
            <Input placeholder={`Search ${typeLabel(it.type).toLowerCase()}…`} value={query}
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doSearch()} />
            <Button variant="outline" onClick={doSearch} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <Search />}
            </Button>
          </div>
          {results.length > 0 && (
            <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
              {results.map((r, idx) => (
                <button key={idx} onClick={() => pick(r)} className="flex w-full items-center gap-3 rounded p-2 text-left hover:bg-card">
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded bg-muted">
                    {r.image && <img src={r.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{r.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{[r.creator, r.year, r.source].filter(Boolean).join(" · ")}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
          <Input placeholder="Title" value={it.title} onChange={(e) => set({ title: e.target.value })} />
          <Input placeholder="Year" value={it.year || ""} onChange={(e) => set({ year: e.target.value })} />
          <Input placeholder="Author / director / artist / host" value={it.creator || ""} onChange={(e) => set({ creator: e.target.value })} />
          <Input placeholder="Cover URL" value={it.image || ""} onChange={(e) => set({ image: e.target.value })} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-md bg-secondary p-1">
            {STATUSES.map((s) => (
              <button key={s.id} onClick={() => set({ status: s.id })}
                className={cn("rounded px-3 py-1 text-sm", it.status === s.id ? "bg-card shadow-sm" : "text-muted-foreground")}>
                {s.label}
              </button>
            ))}
          </div>
          <Stars value={it.rating} onChange={(n) => set({ rating: n })} size={22} />
        </div>

        <Textarea rows={5} placeholder="Your views and thoughts…" value={it.thoughts} onChange={(e) => set({ thoughts: e.target.value })} />

        <div>
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Links (IMDb, Wikipedia, Goodreads…)</p>
          <div className="mb-2 flex flex-wrap gap-2">
            {it.links.map((l) => (
              <span key={l} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs">
                <a href={l} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
                  {linkLabel(l)} <ExternalLink size={11} />
                </a>
                <button onClick={() => set({ links: it.links.filter((x) => x !== l) })}><X size={12} /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="https://www.imdb.com/title/…" value={newLink}
              onChange={(e) => setNewLink(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLink()} />
            <Button variant="outline" onClick={addLink}>Add</Button>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-2">
          {!isNew ? <Button variant="ghost" onClick={onDelete}><Trash2 /> Delete</Button> : <span />}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!it.title.trim()} onClick={async () => {
              try { await copyReview(it); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
            }}>
              {copied ? <Check /> : <Copy />} {copied ? "Copied — paste into Substack" : "Copy for Substack"}
            </Button>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button disabled={!it.title.trim()} onClick={() => onSave(it)}>Save</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
