import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  listEntries,
  upsertEntry,
  deleteEntry,
  listCollections,
  createCollection,
  deleteCollection,
  toggleCollectionEntry,
  type CollectionDto,
} from "./entries.functions";
import { useSession } from "./session";
import { useItems, type Item } from "./media";

export type { CollectionDto };

export function useShelf() {
  const session = useSession();
  const { userId, loading } = session;
  const local = useItems();
  const qc = useQueryClient();

  const cloud = useQuery({
    queryKey: ["entries", userId],
    queryFn: () => listEntries(),
    enabled: !!userId,
    staleTime: 30_000,
  });

  const items = userId ? (cloud.data ?? []) : local.items;

  const save = async (it: Item) => {
    if (userId) {
      const key = ["entries", userId] as const;
      qc.setQueryData<Item[]>(key, (prev) => {
        const exists = (prev ?? []).some((p) => p.id === it.id);
        const next = exists
          ? (prev ?? []).map((p) => (p.id === it.id ? it : p))
          : [it, ...(prev ?? [])];
        return [...next].sort((a, b) => b.createdAt - a.createdAt);
      });
      try {
        await upsertEntry({ data: { entry: it } });
      } catch {
        toast.error("Couldn't save to the cloud — try again");
        void qc.invalidateQueries({ queryKey: key });
      }
    } else {
      local.save(it);
    }
  };

  const remove = async (id: string) => {
    if (userId) {
      const key = ["entries", userId] as const;
      qc.setQueryData<Item[]>(key, (prev) => (prev ?? []).filter((p) => p.id !== id));
      try {
        await deleteEntry({ data: { id } });
      } catch {
        toast.error("Couldn't delete — try again");
        void qc.invalidateQueries({ queryKey: key });
      }
    } else {
      local.remove(id);
    }
  };

  return {
    items,
    save,
    remove,
    signedIn: !!userId,
    email: session.email,
    loading: loading || (!!userId && cloud.isLoading),
  };
}

export function useCollections() {
  const { userId } = useSession();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["collections", userId],
    queryFn: () => listCollections(),
    enabled: !!userId,
    staleTime: 30_000,
  });

  const create = async (name: string): Promise<CollectionDto> => {
    const c = await createCollection({ data: { name } });
    void qc.invalidateQueries({ queryKey: ["collections", userId] });
    return c;
  };
  const remove = async (id: string) => {
    await deleteCollection({ data: { id } });
    void qc.invalidateQueries({ queryKey: ["collections", userId] });
  };
  const toggle = async (collectionId: string, entryId: string, add: boolean) => {
    await toggleCollectionEntry({ data: { collectionId, entryId, add } });
    void qc.invalidateQueries({ queryKey: ["collections", userId] });
  };

  return { collections: q.data ?? [], create, remove, toggle, ready: !!userId && !q.isLoading };
}
