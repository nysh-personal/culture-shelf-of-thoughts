import { useEffect, useState } from "react";

export const MEDIA_TYPES = [
  { id: "book", label: "Books", verb: "Read" },
  { id: "essay", label: "Essays", verb: "Read" },
  { id: "movie", label: "Movies", verb: "Watch" },
  { id: "tv", label: "TV Shows", verb: "Watch" },
  { id: "documentary", label: "Documentaries", verb: "Watch" },
  { id: "music", label: "Music", verb: "Listen" },
  { id: "podcast", label: "Podcasts", verb: "Listen" },
] as const;
export type MediaType = (typeof MEDIA_TYPES)[number]["id"];

export const STATUSES = [
  { id: "want", label: "Want to" },
  { id: "progress", label: "In progress" },
  { id: "done", label: "Finished" },
  { id: "dropped", label: "Dropped" },
] as const;
export type Status = (typeof STATUSES)[number]["id"];

export interface Item {
  id: string;
  type: MediaType;
  title: string;
  creator?: string | undefined;
  year?: string | undefined;
  image?: string | undefined;
  links: string[];
  status: Status;
  rating: number; // 0-5
  thoughts: string;
  tags: string[];
  finishedAt?: string | undefined; // ISO date (yyyy-mm-dd)
  createdAt: number;
  updatedAt: number;
}

const KEY = "shelf-items-v1";

export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const parsed: Item[] = JSON.parse(localStorage.getItem(KEY) || "[]");
      setItems(parsed.map((i) => ({ ...i, tags: i.tags ?? [] })));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);
  const save = (it: Item) =>
    setItems((prev) => {
      const exists = prev.some((p) => p.id === it.id);
      return exists ? prev.map((p) => (p.id === it.id ? it : p)) : [it, ...prev];
    });
  const remove = (id: string) => setItems((prev) => prev.filter((p) => p.id !== id));
  return { items, save, remove, ready };
}

export function linkLabel(url: string) {
  try {
    const h = new URL(url).hostname.replace("www.", "");
    if (h.includes("imdb")) return "IMDb";
    if (h.includes("wikipedia")) return "Wikipedia";
    if (h.includes("goodreads")) return "Goodreads";
    if (h.includes("letterboxd")) return "Letterboxd";
    if (h.includes("spotify")) return "Spotify";
    if (h.includes("apple")) return "Apple";
    if (h.includes("openlibrary")) return "Open Library";
    if (h.includes("youtube")) return "YouTube";
    return h;
  } catch {
    return url;
  }
}
