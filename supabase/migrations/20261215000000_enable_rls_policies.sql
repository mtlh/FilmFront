-- Enable Row-Level Security on every public table and apply least-privilege
-- policies (fixes Supabase Security Advisor `rls_disabled_in_public`).
--
-- Before this migration the tables had RLS disabled, so anyone holding the
-- (public, shipped-to-the-browser) anon key could read, edit and delete every
-- row in every table directly through PostgREST, bypassing the API routes.
--
-- Access model after this migration:
--   * user_nicknames, watchlist, rating, trivia_scores
--       Authenticated users can only touch rows they own
--       (userid = auth.uid()). No anon access at all.
--   * listcontent
--       Authenticated users can only read/modify their own lists through
--       PostgREST. The public "view a shared list by URL" page
--       (pages/list/[listid].tsx) reads the row server-side with the
--       service-role client, so logged-out sharing still works through the
--       website without exposing the table (or its userid column) to anon
--       API enumeration.
--   * quizcontent
--       Any authenticated user may read a quiz (the trivia quiz page already
--       requires login), but only the owner may insert/update/delete.
--       No anon access.
--   * top500, store_api, itemresponse
--       Server-side caches only. No anon/authenticated policies: all reads
--       and writes go through the service-role client in server code
--       (functions/refreshTop500.ts, pages/trivia.tsx and the movie/tv
--       detail pages), which bypasses RLS. Direct PostgREST access with the
--       anon key is denied.
--
-- `userid` is compared as text so the policies work whether the column is
-- uuid or text. Policies are dropped/recreated so the migration is idempotent.

-- ---------------------------------------------------------------------------
-- user_nicknames (owner-only)
-- ---------------------------------------------------------------------------
alter table public.user_nicknames enable row level security;
revoke all on public.user_nicknames from anon, authenticated;
grant select, insert, update, delete on public.user_nicknames to authenticated;
grant all on public.user_nicknames to service_role;

drop policy if exists user_nicknames_owner_select on public.user_nicknames;
create policy user_nicknames_owner_select on public.user_nicknames
    for select to authenticated
    using ((select auth.uid())::text = userid::text);

drop policy if exists user_nicknames_owner_insert on public.user_nicknames;
create policy user_nicknames_owner_insert on public.user_nicknames
    for insert to authenticated
    with check ((select auth.uid())::text = userid::text);

drop policy if exists user_nicknames_owner_update on public.user_nicknames;
create policy user_nicknames_owner_update on public.user_nicknames
    for update to authenticated
    using ((select auth.uid())::text = userid::text)
    with check ((select auth.uid())::text = userid::text);

drop policy if exists user_nicknames_owner_delete on public.user_nicknames;
create policy user_nicknames_owner_delete on public.user_nicknames
    for delete to authenticated
    using ((select auth.uid())::text = userid::text);

-- ---------------------------------------------------------------------------
-- watchlist (owner-only)
-- ---------------------------------------------------------------------------
alter table public.watchlist enable row level security;
revoke all on public.watchlist from anon, authenticated;
grant select, insert, update, delete on public.watchlist to authenticated;
grant all on public.watchlist to service_role;

drop policy if exists watchlist_owner_select on public.watchlist;
create policy watchlist_owner_select on public.watchlist
    for select to authenticated
    using ((select auth.uid())::text = userid::text);

drop policy if exists watchlist_owner_insert on public.watchlist;
create policy watchlist_owner_insert on public.watchlist
    for insert to authenticated
    with check ((select auth.uid())::text = userid::text);

drop policy if exists watchlist_owner_update on public.watchlist;
create policy watchlist_owner_update on public.watchlist
    for update to authenticated
    using ((select auth.uid())::text = userid::text)
    with check ((select auth.uid())::text = userid::text);

drop policy if exists watchlist_owner_delete on public.watchlist;
create policy watchlist_owner_delete on public.watchlist
    for delete to authenticated
    using ((select auth.uid())::text = userid::text);

-- ---------------------------------------------------------------------------
-- rating (owner-only)
-- ---------------------------------------------------------------------------
alter table public.rating enable row level security;
revoke all on public.rating from anon, authenticated;
grant select, insert, update, delete on public.rating to authenticated;
grant all on public.rating to service_role;

drop policy if exists rating_owner_select on public.rating;
create policy rating_owner_select on public.rating
    for select to authenticated
    using ((select auth.uid())::text = userid::text);

drop policy if exists rating_owner_insert on public.rating;
create policy rating_owner_insert on public.rating
    for insert to authenticated
    with check ((select auth.uid())::text = userid::text);

drop policy if exists rating_owner_update on public.rating;
create policy rating_owner_update on public.rating
    for update to authenticated
    using ((select auth.uid())::text = userid::text)
    with check ((select auth.uid())::text = userid::text);

drop policy if exists rating_owner_delete on public.rating;
create policy rating_owner_delete on public.rating
    for delete to authenticated
    using ((select auth.uid())::text = userid::text);

-- ---------------------------------------------------------------------------
-- trivia_scores (owner-only; upsert onConflict=userid needs insert+update)
-- ---------------------------------------------------------------------------
alter table public.trivia_scores enable row level security;
revoke all on public.trivia_scores from anon, authenticated;
grant select, insert, update, delete on public.trivia_scores to authenticated;
grant all on public.trivia_scores to service_role;

drop policy if exists trivia_scores_owner_select on public.trivia_scores;
create policy trivia_scores_owner_select on public.trivia_scores
    for select to authenticated
    using ((select auth.uid())::text = userid::text);

drop policy if exists trivia_scores_owner_insert on public.trivia_scores;
create policy trivia_scores_owner_insert on public.trivia_scores
    for insert to authenticated
    with check ((select auth.uid())::text = userid::text);

drop policy if exists trivia_scores_owner_update on public.trivia_scores;
create policy trivia_scores_owner_update on public.trivia_scores
    for update to authenticated
    using ((select auth.uid())::text = userid::text)
    with check ((select auth.uid())::text = userid::text);

drop policy if exists trivia_scores_owner_delete on public.trivia_scores;
create policy trivia_scores_owner_delete on public.trivia_scores
    for delete to authenticated
    using ((select auth.uid())::text = userid::text);

-- ---------------------------------------------------------------------------
-- listcontent (owner-only via API; shared-list page reads via service role)
-- ---------------------------------------------------------------------------
alter table public.listcontent enable row level security;
revoke all on public.listcontent from anon, authenticated;
grant select, insert, update, delete on public.listcontent to authenticated;
grant all on public.listcontent to service_role;

drop policy if exists listcontent_owner_select on public.listcontent;
create policy listcontent_owner_select on public.listcontent
    for select to authenticated
    using ((select auth.uid())::text = userid::text);

drop policy if exists listcontent_owner_insert on public.listcontent;
create policy listcontent_owner_insert on public.listcontent
    for insert to authenticated
    with check ((select auth.uid())::text = userid::text);

drop policy if exists listcontent_owner_update on public.listcontent;
create policy listcontent_owner_update on public.listcontent
    for update to authenticated
    using ((select auth.uid())::text = userid::text)
    with check ((select auth.uid())::text = userid::text);

drop policy if exists listcontent_owner_delete on public.listcontent;
create policy listcontent_owner_delete on public.listcontent
    for delete to authenticated
    using ((select auth.uid())::text = userid::text);

-- ---------------------------------------------------------------------------
-- quizcontent (authenticated read, owner-only writes, no anon access)
-- ---------------------------------------------------------------------------
alter table public.quizcontent enable row level security;
revoke all on public.quizcontent from anon, authenticated;
grant select, insert, update, delete on public.quizcontent to authenticated;
grant all on public.quizcontent to service_role;

drop policy if exists quizcontent_authenticated_select on public.quizcontent;
create policy quizcontent_authenticated_select on public.quizcontent
    for select to authenticated
    using ((select auth.uid()) is not null);

drop policy if exists quizcontent_owner_insert on public.quizcontent;
create policy quizcontent_owner_insert on public.quizcontent
    for insert to authenticated
    with check ((select auth.uid())::text = userid::text);

drop policy if exists quizcontent_owner_update on public.quizcontent;
create policy quizcontent_owner_update on public.quizcontent
    for update to authenticated
    using ((select auth.uid())::text = userid::text)
    with check ((select auth.uid())::text = userid::text);

drop policy if exists quizcontent_owner_delete on public.quizcontent;
create policy quizcontent_owner_delete on public.quizcontent
    for delete to authenticated
    using ((select auth.uid())::text = userid::text);

-- ---------------------------------------------------------------------------
-- top500 (server-side cache only; service-role reads/writes, no API access)
-- ---------------------------------------------------------------------------
alter table public.top500 enable row level security;
revoke all on public.top500 from anon, authenticated;
grant all on public.top500 to service_role;
-- Intentionally no policies for anon/authenticated: with RLS enabled and no
-- permissive policy, PostgREST access is denied. The service role bypasses
-- RLS, so server-side refresh/read code keeps working.

-- ---------------------------------------------------------------------------
-- store_api (server-side cache only; service-role reads/writes)
-- ---------------------------------------------------------------------------
alter table public.store_api enable row level security;
revoke all on public.store_api from anon, authenticated;
grant all on public.store_api to service_role;

-- ---------------------------------------------------------------------------
-- itemresponse (server-side cache only; service-role reads/writes)
-- ---------------------------------------------------------------------------
alter table public.itemresponse enable row level security;
revoke all on public.itemresponse from anon, authenticated;
grant all on public.itemresponse to service_role;
