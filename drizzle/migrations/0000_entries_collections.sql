create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null,
  title text not null,
  creator text,
  year text,
  image text,
  links text[] not null default '{}',
  status text not null default 'want',
  rating smallint not null default 0,
  thoughts text not null default '',
  tags text[] not null default '{}',
  finished_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index entries_user_idx on public.entries (user_id, updated_at desc);

grant select, insert, update, delete on public.entries to authenticated;
grant all on public.entries to service_role;
alter table public.entries enable row level security;
create policy "Users read own entries" on public.entries for select to authenticated using (user_id = auth.uid());
create policy "Users insert own entries" on public.entries for insert to authenticated with check (user_id = auth.uid());
create policy "Users update own entries" on public.entries for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own entries" on public.entries for delete to authenticated using (user_id = auth.uid());

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.collections to authenticated;
grant all on public.collections to service_role;
alter table public.collections enable row level security;
create policy "Users read own collections" on public.collections for select to authenticated using (user_id = auth.uid());
create policy "Users insert own collections" on public.collections for insert to authenticated with check (user_id = auth.uid());
create policy "Users update own collections" on public.collections for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own collections" on public.collections for delete to authenticated using (user_id = auth.uid());

create table public.collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  unique (collection_id, entry_id)
);

grant select, insert, delete on public.collection_items to authenticated;
grant all on public.collection_items to service_role;
alter table public.collection_items enable row level security;
create policy "Users read own collection items" on public.collection_items for select to authenticated using (user_id = auth.uid());
create policy "Users insert own collection items" on public.collection_items for insert to authenticated with check (user_id = auth.uid());
create policy "Users delete own collection items" on public.collection_items for delete to authenticated using (user_id = auth.uid());
