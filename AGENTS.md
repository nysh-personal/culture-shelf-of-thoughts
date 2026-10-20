<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Architecture rules

- Cloud saving is live: entries live in the `entries`/`collections`/`collection_items` tables (Lovable Cloud, RLS per user). Reads/mutations go through server functions in `src/lib/entries.functions.ts` with `requireSupabaseAuth`; the UI reads them through `src/lib/shelf.ts` (TanStack Query).
- Signed-out visitors keep a localStorage-only library (`shelf-items-v1`); there is no automatic migration of local data to the cloud (user chose "start fresh"). Do not add one unless asked.
- Item dates: `finishedAt` (yyyy-mm-dd) is set when an entry is saved with status `done` and cleared otherwise; stats derive from it.
- Client item ids are generated with `crypto.randomUUID()` and upserted with `onConflict: "id"` — keep the `entries.id` PK default and client-supplied ids in sync.
- Auth sign-in lives at `/auth` (email/password + Google + Lovable via the generated `lovable` helper); password reset at `/reset-password`. Keep these public routes.
