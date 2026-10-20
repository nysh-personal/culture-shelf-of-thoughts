import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Trash2, ExternalLink, X, Loader2, Copy, Check, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { copyReview, copyRoundup, roundupText } from "@/lib/share";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MEDIA_TYPES, STATUSES, linkLabel, type Item, type MediaType } from "@/lib/media";
import { searchMedia, type SearchResult } from "@/lib/search.functions";
import { useShelf, useCollections, type CollectionDto } from "@/lib/shelf";
import { Stars } from "@/components/stars";
import { SiteHeader } from "@/components/site-header";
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

function blank(type: MediaType): Item {
  return {
    id: crypto.randomUUID(),
    type,
    title: "",
    links: [],
    status: "want",
    rating: 0,
    thoughts: "",
    tags: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function Index() {
  const { items, save, remove, signedIn, loading } = useShelf();
  const collections = useCollections();
  const [type, setType] = useState<MediaType | "all">("all");
  const [status, setStatus] = useState<string>("all");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [collectionId, setCollectionId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Item | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [roundupOpen, setRoundupOpen] = useState(false);
  const [newCollectionOpen, setNewCollectionOpen] = useState(false);

  const allTags = useMemo(() => [...new Set(items.flatMap((i) => i.tags ?? []))].sort(), [items]);
  const activeCollection = collections.collections.find((c) => c.id === collectionId);
  const memberIds = activeCollection ? new Set(activeCollection.entryIds) : null;

  const shown = items.filter(
    (i) =>
      (type === "all" || i.type === type) &&
      (status === "all" || i.status === status) &&
      (!tag || (i.tags ?? []).includes(tag)) &&
      (!memberIds || memberIds.has(i.id)) &&
      (i.title + " " + (i.creator || "") + " " + i.thoughts).toLowerCase().includes(q.toLowerCase()),
  );

  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const selectedItems = items.filter((i) => selected.has(i.id));

  const finalize = (it: Item): Item => ({
    ...it,
    tags: it.tags ?? [],
    finishedAt: it.status === "done" ? it.finishedAt || new Date().toISOString().slice(0, 10) : undefined,
    updatedAt: Date.now(),
  });

  return (
    <div className="min-h-screen pb-24">
      <SiteHeader />

      <div className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 py-10">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Read · Watch · Listen</p>
            <h1 className="mt-2 font-display text-6xl font-extrabold tracking-tight">Shelf</h1>
            <p className="mt-2 text-muted-foreground">
              {loading
                ? "Loading your shelf…"
                : `${items.length} entries · ${items.filter((i) => i.status === "done").length} finished`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => setEditing(blank(type === "all" ? "book" : type))}>
              <Plus /> Add entry
            </Button>
            <Button size="lg" variant="outline" onClick={() => { setSelecting(true); setSelected(new Set()); }}>
              <ListChecks /> Make roundup
            </Button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <nav className="flex flex-wrap gap-2">
          {[{ id: "all", label: "Everything" }, ...MEDIA_TYPES].map((m) => (
            <button
              key={m.id}
              onClick={() => setType(m.id as MediaType | "all")}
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

        {signedIn && collections.collections.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs uppercase tracking-wider text-muted-foreground">Collections</span>
            {collections.collections.map((c) => (
              <span
                key={c.id}
                className={cn(
                  "inline-flex items-center rounded-full border text-sm",
                  collectionId === c.id ? "border-foreground bg-foreground text-background" : "hover:bg-secondary",
                )}
              >
                <button onClick={() => setCollectionId(collectionId === c.id ? null : c.id)} className="py-1.5 pl-4 pr-2">
                  {c.name} <span className="opacity-60">{c.entryIds.length}</span>
                </button>
                <button
                  onClick={() => collections.remove(c.id).catch(() => toast.error("Couldn't delete collection"))}
                  className="pr-2 opacity-50 hover:opacity-100"
                  aria-label={`Delete collection ${c.name}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setNewCollectionOpen(true)}>
              <Plus size={14} /> New
            </Button>
          </div>
        )}

        {signedIn && collections.collections.length === 0 && collections.ready && (
          <div className="mt-4">
            <Button variant="ghost" size="sm" onClick={() => setNewCollectionOpen(true)}>
              <Plus size={14} /> New collection (e.g. "2026 goals", "sci-fi")
            </Button>
          </div>
        )}

        {allTags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs uppercase tracking-wider text-muted-foreground">Tags</span>
            {allTags.map((t) => (
              <button
                key={t}
                onClick={() => setTag(tag === t ? null : t)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs",
                  tag === t ? "border-accent bg-accent text-accent-foreground" : "hover:bg-secondary",
                )}
              >
                #{t}
              </button>
            ))}
          </div>
        )}

        {shown.length === 0 ? (
          <div className="py-24 text-center">
            <h2 className="font-display text-3xl font-semibold">
              {loading ? "Loading…" : "Nothing here yet"}
            </h2>
            {!loading && (
              <>
                <p className="mt-2 text-muted-foreground">Add a book, film, album or podcast to start your shelf.</p>
                {!signedIn && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Entries are saved in this browser only.{" "}
                    <Link to="/auth" search={{ redirect: undefined }} className="underline underline-offset-2">
                      Sign in
                    </Link>{" "}
                    to sync them across devices.
                  </p>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((i) => (
              <button
                key={i.id}
                onClick={() => (selecting ? toggleSelect(i.id) : setEditing(i))}
                className="group relative text-left"
              >
                {selecting && (
                  <span
                    className={cn(
                      "absolute left-2 top-2 z-10 grid size-6 place-items-center rounded-full border bg-background/90",
                      selected.has(i.id) && "border-foreground bg-foreground text-background",
                    )}
                  >
                    {selected.has(i.id) && <Check size={14} />}
                  </span>
                )}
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
                {i.creator && (
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {i.creator}
                    {i.year && ` · ${i.year}`}
                  </p>
                )}
                {i.rating > 0 && (
                  <div className="mt-1">
                    <Stars value={i.rating} size={14} />
                  </div>
                )}
                {(i.tags ?? []).length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">{i.tags.map((t) => `#${t}`).join(" ")}</p>
                )}
                {i.thoughts && <p className="mt-2 line-clamp-2 text-sm italic text-muted-foreground">"{i.thoughts}"</p>}
              </button>
            ))}
          </div>
        )}
      </main>

      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
            <span className="text-sm text-muted-foreground">
              {selected.size} selected — click covers to pick
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setSelecting(false); setSelected(new Set()); }}>
                Cancel
              </Button>
              <Button disabled={selected.size === 0} onClick={() => setRoundupOpen(true)}>
                Preview roundup
              </Button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <Editor
          item={editing}
          isNew={!items.some((i) => i.id === editing.id)}
          collections={collections}
          signedIn={signedIn}
          onClose={() => setEditing(null)}
          onSave={(it) => {
            save(finalize(it));
            setEditing(null);
          }}
          onDelete={() => {
            remove(editing.id);
            setEditing(null);
          }}
        />
      )}

      {roundupOpen && (
        <RoundupDialog
          items={selectedItems}
          onClose={() => { setRoundupOpen(false); setSelecting(false); setSelected(new Set()); }}
        />
      )}

      {newCollectionOpen && (
        <NewCollectionDialog
          onCreate={async (name) => {
            await collections.create(name);
            setNewCollectionOpen(false);
          }}
          onClose={() => setNewCollectionOpen(false)}
        />
      )}
    </div>
  );
}

function Editor({ item, isNew, signedIn, collections, onClose, onSave, onDelete }: {
  item: Item;
  isNew: boolean;
  signedIn: boolean;
  collections: ReturnType<typeof useCollections>;
  onClose: () => void;
  onSave: (i: Item) => void;
  onDelete: () => void;
}) {
  const [it, setIt] = useState<Item>(item);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [newLink, setNewLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [tagText, setTagText] = useState((item.tags ?? []).join(", "));
  const [memberIds, setMemberIds] = useState<Set<string>>(
    () => new Set(collections.collections.filter((c) => c.entryIds.includes(item.id)).map((c) => c.id)),
  );
  const set = (p: Partial<Item>) => setIt((x) => ({ ...x, ...p }));

  const doSearch = async () => {
    setLoading(true);
    try {
      setResults(await searchMedia({ data: { q: query, type: it.type } }));
    } finally {
      setLoading(false);
    }
  };
  const pick = (r: SearchResult) => {
    set({
      title: r.title,
      creator: r.creator,
      year: r.year,
      image: r.image || it.image,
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
  const toggleMember = (cid: string) => {
    const add = !memberIds.has(cid);
    setMemberIds((prev) => {
      const next = new Set(prev);
      if (add) next.add(cid);
      else next.delete(cid);
      return next;
    });
    collections.toggle(cid, it.id, add).catch(() => toast.error("Couldn't update collection"));
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{isNew ? "New entry" : it.title}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {MEDIA_TYPES.map((m) => (
            <button
              key={m.id}
              onClick={() => set({ type: m.id })}
              className={cn(
                "rounded-full border px-3 py-1 text-xs",
                it.type === m.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="rounded-md bg-secondary p-3">
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Look it up</p>
          <div className="flex gap-2">
            <Input
              placeholder={`Search ${typeLabel(it.type).toLowerCase()}…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doSearch()}
            />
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
                    <p className="truncate text-xs text-muted-foreground">
                      {[r.creator, r.year, r.source].filter(Boolean).join(" · ")}
                    </p>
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
              <button
                key={s.id}
                onClick={() => set({ status: s.id })}
                className={cn("rounded px-3 py-1 text-sm", it.status === s.id ? "bg-card shadow-sm" : "text-muted-foreground")}
              >
                {s.label}
              </button>
            ))}
          </div>
          <Stars value={it.rating} onChange={(n) => set({ rating: n })} size={22} />
        </div>

        <Textarea rows={5} placeholder="Your views and thoughts…" value={it.thoughts} onChange={(e) => set({ thoughts: e.target.value })} />

        <Input
          placeholder="Tags (comma separated, e.g. sci-fi, reread)"
          value={tagText}
          onChange={(e) => setTagText(e.target.value)}
        />

        {signedIn && collections.ready && collections.collections.length > 0 && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Collections</p>
            <div className="flex flex-wrap gap-1.5">
              {collections.collections.map((c) => (
                <button
                  key={c.id}
                  onClick={() => toggleMember(c.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs",
                    memberIds.has(c.id) ? "border-accent bg-accent text-accent-foreground" : "hover:bg-secondary",
                  )}
                >
                  {memberIds.has(c.id) ? "✓ " : "+ "}
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Links (IMDb, Wikipedia, Goodreads…)</p>
          <div className="mb-2 flex flex-wrap gap-2">
            {it.links.map((l) => (
              <span key={l} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs">
                <a href={l} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
                  {linkLabel(l)} <ExternalLink size={11} />
                </a>
                <button onClick={() => set({ links: it.links.filter((x) => x !== l) })}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="https://www.imdb.com/title/…"
              value={newLink}
              onChange={(e) => setNewLink(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addLink()}
            />
            <Button variant="outline" onClick={addLink}>
              Add
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-2">
          {!isNew ? (
            <Button variant="ghost" onClick={onDelete}>
              <Trash2 /> Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!it.title.trim()}
              onClick={async () => {
                try {
                  await copyReview(it);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {}
              }}
            >
              {copied ? <Check /> : <Copy />} {copied ? "Copied — paste into Substack" : "Copy for Substack"}
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={!it.title.trim()}
              onClick={() => onSave({ ...it, tags: tagText.split(",").map((t) => t.trim()).filter(Boolean) })}
            >
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RoundupDialog({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const [title, setTitle] = useState("Everything I read, watched & listened to");
  const [intro, setIntro] = useState("");
  const [copied, setCopied] = useState<"rich" | "plain" | null>(null);
  const flash = (k: "rich" | "plain") => {
    setCopied(k);
    setTimeout(() => setCopied(null), 2000);
  };
  const copyRich = async () => {
    try {
      await copyRoundup(items, title, intro);
      flash("rich");
    } catch {
      toast.error("Couldn't access the clipboard");
    }
  };
  const copyPlain = async () => {
    try {
      await navigator.clipboard.writeText(roundupText(items, title, intro));
      flash("plain");
    } catch {
      toast.error("Couldn't access the clipboard");
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Roundup — {items.length} {items.length === 1 ? "entry" : "entries"}</DialogTitle>
        </DialogHeader>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Roundup title" />
        <Textarea rows={3} placeholder="Optional intro (what month, why these…)…" value={intro} onChange={(e) => setIntro(e.target.value)} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={copyPlain}>
            {copied === "plain" ? <Check /> : <Copy />} {copied === "plain" ? "Copied" : "Copy plain text"}
          </Button>
          <Button onClick={copyRich}>
            {copied === "rich" ? <Check /> : <Copy />}{" "}
            {copied === "rich" ? "Copied — paste into Substack" : "Copy for Substack"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Open Substack, start a new post, and paste with Cmd/Ctrl+V. Covers and formatting come along with the rich version.
        </p>
      </DialogContent>
    </Dialog>
  );
}

function NewCollectionDialog({ onCreate, onClose }: { onCreate: (name: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const create = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onCreate(name.trim());
    } catch {
      toast.error("Couldn't create collection");
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">New collection</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          placeholder='e.g. "2026 goals", "sci-fi"'
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && create()}
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy || !name.trim()} onClick={create}>
            {busy && <Loader2 className="animate-spin" />} Create
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
