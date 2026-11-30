type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue>;

const TMDB_BASE = "https://api.themoviedb.org/3";

/**
 * Server-side TMDB request with the Next.js data cache enabled.
 *
 * Catalogue endpoints change at most once a day, so responses are reused for
 * an hour instead of hitting TMDB on every server-rendered request.
 */
export async function tmdb<T = any>(
  path: string,
  params?: QueryParams,
  revalidate = 3600
): Promise<T> {
  const search = new URLSearchParams();

  if (process.env.NEXT_PUBLIC_APIKEY) {
    search.set("api_key", process.env.NEXT_PUBLIC_APIKEY);
  }
  if (!params || !("language" in params)) {
    search.set("language", "en-US");
  }
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) {
      search.set(key, String(value));
    }
  }

  const response = await fetch(
    `${TMDB_BASE}/${path.replace(/^\//, "")}?${search.toString()}`,
    { next: { revalidate } }
  );

  if (!response.ok) {
    throw new Error(`TMDB ${path} responded ${response.status}`);
  }

  return (await response.json()) as T;
}
