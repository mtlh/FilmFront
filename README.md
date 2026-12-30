# FilmFront
![FilmFront homepage](public/filmfront_thumb.jpg)

## About
Movie site made using TMDb API that allows users to search new movies, tv shows and actors, create lists and answer trivia questions.

## Demo
This project is deployed directly onto Vercel. 
[filmfront.vercel.app](https://filmfront.vercel.app/)

## Technologies
- TailwindCSS
- Typescript
- React
- NextJS
- Supabase
- Vercel (hosting)

## How to deploy locally
Follow the steps below:
1. Download code from this repository.
2. Install every dependency.
```typescript
npm install
```
3. Create api keys from the following sources:
    1. [Supabase](https://supabase.com/dashboard/projects)

4. Get all required keys setup in a .env file (see `.env.example`).
```typescript
NEXT_PUBLIC_SUPABASE_URL='https://supabaseurl.supabase.co'
NEXT_PUBLIC_SUPABASE_ANON_KEY='supabaseanonkey'
SUPABASE_SERVICE_ROLE_KEY='supabaseservicerolekey'
BASE_URL='http://localhost:3000/'
TMDB_APIKEY='apikey'
```
The BASE_URL must be configured based on which port you are using, when creating a hosted version this must be update to be the final url eg. https://filmfront.vercel.app/

> **Security:** `SUPABASE_SERVICE_ROLE_KEY` bypasses Row-Level Security. It is
> server-only: never rename it to a `NEXT_PUBLIC_*` variable, never commit a
> real value, and only set it in your local `.env` and your host's server
> environment (e.g. Vercel project settings). The anon key is public by
> design and must only ever be protected by RLS policies.

## Database security (Row-Level Security)

Every table in the `public` schema has RLS enabled with least-privilege
policies, applied from `supabase/migrations/20261215000000_enable_rls_policies.sql`:

- `user_nicknames`, `watchlist`, `rating`, `trivia_scores`, `listcontent`:
  authenticated users can only access rows where `userid = auth.uid()`.
  There are no `anon` policies, so the public anon key cannot read or write
  these tables through PostgREST.
- `top500`, `store_api`: server-side caches with no
  anon/authenticated policies. All access goes through the service-role
  client in server code. (The former `itemresponse` detail-payload cache
  table is no longer used by the code — it grew without bound to ~2.8 GB /
  243k rows and breached the free plan's 500 MB database-size quota — and
  can be dropped; detail payloads are served by the Next.js data cache
  and CDN headers instead.) Shared lists (`/list/<listid>`) are likewise read
  server-side with the service role on that page, while edits remain
  owner-only through the API routes.

Deployment order matters:

1. Add `SUPABASE_SERVICE_ROLE_KEY` (and the `NEXT_PUBLIC_*` vars) to the
   hosting environment, then deploy this code. The service-role client
   works whether or not RLS has been applied yet.
2. Apply the migration (Supabase CLI: `supabase db push`, or paste the file
   into the dashboard SQL Editor for the FilmFront project) so RLS locks
   the tables down.
3. Re-run Dashboard → Security Advisors and confirm
   `rls_disabled_in_public` is clear. Afterwards, anonymous PostgREST
   requests (e.g. `GET /rest/v1/watchlist` with only the anon key) must
   return no rows / be denied, and a second signed-in user must not be
   able to read the first user's rows.

5. Run locally
```typescript
 npm run dev
```

6. Enjoy!
