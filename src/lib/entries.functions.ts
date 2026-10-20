import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { Item, MediaType, Status } from "./media";

type EntryRow = Database["public"]["Tables"]["entries"]["Row"];
type CollectionRow = Database["public"]["Tables"]["collections"]["Row"];

export interface CollectionDto {
  id: string;
  name: string;
  entryIds: string[];
}

function rowToItem(row: EntryRow): Item {
  return {
    id: row.id,
    type: row.type as MediaType,
    title: row.title,
    creator: row.creator ?? undefined,
    year: row.year ?? undefined,
    image: row.image ?? undefined,
    links: row.links ?? [],
    status: row.status as Status,
    rating: row.rating,
    thoughts: row.thoughts,
    tags: row.tags ?? [],
    finishedAt: row.finished_at ?? undefined,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

export const listEntries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("entries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(rowToItem);
  });

export const upsertEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { entry: Item }) => input)
  .handler(async ({ data, context }) => {
    const it = data.entry;
    const row = {
      id: it.id,
      user_id: context.userId,
      type: it.type,
      title: it.title,
      creator: it.creator ?? null,
      year: it.year ?? null,
      image: it.image ?? null,
      links: it.links,
      status: it.status,
      rating: it.rating,
      thoughts: it.thoughts,
      tags: it.tags,
      finished_at: it.finishedAt ?? null,
      created_at: new Date(it.createdAt).toISOString(),
      updated_at: new Date(it.updatedAt).toISOString(),
    };
    const { error } = await context.supabase.from("entries").upsert(row, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("entries").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listCollections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [cols, items] = await Promise.all([
      context.supabase.from("collections").select("*").order("created_at", { ascending: true }),
      context.supabase.from("collection_items").select("collection_id, entry_id"),
    ]);
    if (cols.error) throw new Error(cols.error.message);
    if (items.error) throw new Error(items.error.message);
    const map = new Map<string, string[]>();
    for (const i of items.data ?? []) {
      const list = map.get(i.collection_id) ?? [];
      list.push(i.entry_id);
      map.set(i.collection_id, list);
    }
    return (cols.data ?? []).map((c: CollectionRow) => ({
      id: c.id,
      name: c.name,
      entryIds: map.get(c.id) ?? [],
    }));
  });

export const createCollection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { name: string }) => input)
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("collections")
      .insert({ user_id: context.userId, name: data.name.trim() })
      .select("id, name")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id, name: row.name, entryIds: [] };
  });

export const deleteCollection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("collections").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const toggleCollectionEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { collectionId: string; entryId: string; add: boolean }) => input)
  .handler(async ({ data, context }) => {
    if (data.add) {
      const { error } = await context.supabase
        .from("collection_items")
        .upsert(
          { collection_id: data.collectionId, entry_id: data.entryId, user_id: context.userId },
          { onConflict: "collection_id,entry_id" },
        );
      if (error) throw new Error(error.message);
    } else {
      const { error } = await context.supabase
        .from("collection_items")
        .delete()
        .eq("collection_id", data.collectionId)
        .eq("entry_id", data.entryId);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
