import { createServerFn } from "@tanstack/react-start";

export interface SearchResult {
  title: string;
  creator?: string;
  year?: string;
  image?: string;
  link?: string;
  source: string;
}

async function wiki(q: string, hint = ""): Promise<SearchResult[]> {
  const r = await fetch(
    `https://en.wikipedia.org/w/rest.php/v1/search/title?q=${encodeURIComponent(q + hint)}&limit=8`,
    { headers: { "User-Agent": "ShelfTracker/1.0" } },
  );
  if (!r.ok) return [];
  const d: any = await r.json();
  return (d.pages || []).map((p: any) => ({
    title: p.title,
    creator: p.description || undefined,
    image: p.thumbnail?.url ? "https:" + p.thumbnail.url : undefined,
    link: `https://en.wikipedia.org/wiki/${p.key}`,
    source: "Wikipedia",
  }));
}

async function itunes(q: string, media: string, entity?: string): Promise<SearchResult[]> {
  const u = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=${media}${entity ? `&entity=${entity}` : ""}&limit=10`;
  const r = await fetch(u);
  if (!r.ok) return [];
  const d: any = await r.json();
  return (d.results || []).map((x: any) => ({
    title: x.collectionName && media !== "movie" ? x.collectionName : x.trackName || x.collectionName,
    creator: x.artistName,
    year: x.releaseDate?.slice(0, 4),
    image: x.artworkUrl100?.replace("100x100", "400x400"),
    link: x.collectionViewUrl || x.trackViewUrl,
    source: "Apple",
  }));
}

async function openLibrary(q: string): Promise<SearchResult[]> {
  const r = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=10`);
  if (!r.ok) return [];
  const d: any = await r.json();
  return (d.docs || []).map((b: any) => ({
    title: b.title,
    creator: b.author_name?.join(", "),
    year: b.first_publish_year ? String(b.first_publish_year) : undefined,
    image: b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : undefined,
    link: `https://openlibrary.org${b.key}`,
    source: "Open Library",
  }));
}

export const searchMedia = createServerFn({ method: "GET" })
  .inputValidator((d: { q: string; type: string }) => ({
    q: String(d.q).slice(0, 200),
    type: String(d.type),
  }))
  .handler(async ({ data }): Promise<SearchResult[]> => {
    const { q, type } = data;
    if (!q.trim()) return [];
    try {
      switch (type) {
        case "book":
          return await openLibrary(q);
        case "movie":
          return await itunes(q, "movie");
        case "tv":
          return [...(await itunes(q, "tvShow", "tvSeason")), ...(await wiki(q, " TV series"))];
        case "documentary":
          return [...(await itunes(q, "movie")), ...(await wiki(q))];
        case "music":
          return await itunes(q, "music", "album");
        case "podcast":
          return await itunes(q, "podcast");
        default:
          return await wiki(q);
      }
    } catch (e) {
      console.error(e);
      return [];
    }
  });
