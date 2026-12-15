import { createSupabaseServiceRoleClient } from './supabaseServiceClient';
import type { SupabaseClient } from "@supabase/supabase-js";

const BASE_IMG = "https://image.tmdb.org/t/p/w500";
const MAX_PAGES = 19;
const FETCH_TIMEOUT_MS = 10_000;
const FAILURE_COOLDOWN_MS = 60_000;

type MovieResult = {
    title: string;
    popularity: number;
    poster_path: string | null;
    id: number;
    original_language: string;
    genre_ids: number[];
    release_date: string;
    vote_average: number;
};

type TvResult = {
    name: string;
    popularity: number;
    poster_path: string | null;
    id: number;
    original_language: string;
    genre_ids: number[];
    first_air_date: string;
    vote_average: number;
};

// Requests that arrive while a refresh is running share the same promise.
let inFlight: Promise<boolean> | null = null;
// After a failed refresh, wait a minute before another request retries.
let cooldownUntil = 0;

async function tmdbPage(path: string, apiKey: string, signal: AbortSignal) {
    const response = await fetch(`https://api.themoviedb.org/3${path}&api_key=${encodeURIComponent(apiKey)}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)]),
    });

    if (!response.ok) {
        throw new Error(`TMDb request failed with ${response.status}`);
    }

    return response.json();
}

function imageFor(posterPath: string | null, name: string) {
    return posterPath == null ? "https://eu.ui-avatars.com/api/?name=" + encodeURIComponent(name) : BASE_IMG + posterPath;
}

function currentMonth() {
    return new Date().getMonth().toString() + new Date().getFullYear().toString();
}

/**
 * Atomically claims the monthly refresh by advancing `top500.month`.
 *
 * The conditional update is the cross-instance gate: two serverless instances
 * racing on the same old month both send WHERE month = <old>, but only the
 * first commits, and the second re-evaluates the predicate after the row lock
 * is released and matches zero rows. Without this, every instance could pass a
 * plain read-then-write check and each fire ~38 TMDb requests.
 */
type RefreshClaim = { claimed: boolean; previousMonth: string; created: boolean };

const NO_CLAIM: RefreshClaim = { claimed: false, previousMonth: "", created: false };

async function claimRefresh(supabase: SupabaseClient, month: string): Promise<RefreshClaim> {
    const { data: existing, error } = await supabase.from("top500").select("month").eq("id", 1).maybeSingle();

    if (error) {
        console.error("refreshTop500 lookup failed", error.message);
        return NO_CLAIM;
    }

    const previousMonth = typeof existing?.month === "string" ? existing.month : "";
    if (existing && previousMonth === month) {
        return { claimed: false, previousMonth, created: false };
    }

    if (existing) {
        const { data, error: claimError } = await supabase
            .from("top500")
            .update({ month: month })
            .eq("id", 1)
            .eq("month", previousMonth)
            .select("id");

        if (claimError) {
            console.error("refreshTop500 claim failed", claimError.message);
            return { claimed: false, previousMonth, created: false };
        }

        return { claimed: (data?.length ?? 0) > 0, previousMonth, created: false };
    }

    const { data, error: claimError } = await supabase
        .from("top500")
        .upsert({ id: 1, movie: [], tv: [], month: month }, { onConflict: "id", ignoreDuplicates: true })
        .select("id");

    if (claimError) {
        console.error("refreshTop500 claim failed", claimError.message);
        return NO_CLAIM;
    }

    return { claimed: (data?.length ?? 0) > 0, previousMonth, created: true };
}

async function releaseClaim(supabase: SupabaseClient, month: string, claim: RefreshClaim) {
    // A placeholder row we created must be removed, otherwise trivia would see
    // an empty cache (and crash/redirect) until a later retry succeeds.
    const query = claim.created
        ? supabase.from("top500").delete().eq("id", 1).eq("month", month)
        : supabase.from("top500").update({ month: claim.previousMonth }).eq("id", 1).eq("month", month);

    const { error } = await query;

    if (error) {
        console.error("refreshTop500 claim release failed", error.message);
    }
}

async function runRefresh(): Promise<boolean> {
    const apiKey = process.env.TMDB_APIKEY || process.env.NEXT_PUBLIC_APIKEY;
    if (!apiKey) {
        console.error("refreshTop500 is missing the TMDB API key");
        return false;
    }

    // top500 has no anon/authenticated policies under RLS; the monthly
    // claim, publish and rollback writes must use the service role.
    const supabase = createSupabaseServiceRoleClient();
    const month = currentMonth();

    const claim = await claimRefresh(supabase, month);
    if (!claim.claimed) {
        return false;
    }

    const movieArr: (string | number | number[])[][] = [];
    const tvArr: (string | number | number[])[][] = [];
    const controller = new AbortController();
    // Fetch all pages concurrently so a refresh fits in an SSR function's
    // time budget; results are consumed in page order to keep the lists
    // consistent with the previous implementation.
    const pages = Array.from({ length: MAX_PAGES }, (_, index) => index + 1);
    const requests = pages.map(async (counter) => {
        const [moviePage, tvPage] = await Promise.all([
            tmdbPage(`/movie/top_rated?page=${counter}&language=en-US&include_adult=false`, apiKey, controller.signal),
            tmdbPage(`/tv/top_rated?page=${counter}&language=en-US&include_adult=false`, apiKey, controller.signal),
        ]);

        return { moviePage, tvPage };
    });

    try {
        const pageResults = await Promise.all(requests);

        for (const { moviePage, tvPage } of pageResults) {
            (moviePage.results as MovieResult[]).forEach((movie) => {
                if (movie.original_language !== "en") return;
                movieArr.push([
                    movie.title,
                    movie.popularity,
                    imageFor(movie.poster_path, movie.title),
                    movie.id,
                    movie.genre_ids,
                    movie.release_date,
                    movie.vote_average,
                ]);
            });

            (tvPage.results as TvResult[]).forEach((tv) => {
                if (tv.original_language !== "en") return;
                tvArr.push([
                    tv.name,
                    tv.popularity,
                    imageFor(tv.poster_path, tv.name),
                    tv.id,
                    tv.genre_ids,
                    tv.first_air_date,
                    tv.vote_average,
                ]);
            });
        }
    } catch (error) {
        // Stop the remaining requests and wait for them to settle before
        // releasing the claim, so a retry cannot overlap this batch.
        controller.abort();
        await Promise.allSettled(requests);

        console.error("refreshTop500 fetch failed", error instanceof Error ? error.message : error);
        await releaseClaim(supabase, month, claim);
        cooldownUntil = Date.now() + FAILURE_COOLDOWN_MS;
        return false;
    }

    if (movieArr.length < 2 || tvArr.length < 2) {
        console.error("refreshTop500 received an incomplete payload");
        await releaseClaim(supabase, month, claim);
        cooldownUntil = Date.now() + FAILURE_COOLDOWN_MS;
        return false;
    }

    // Conditional write: only the instance that still owns the claim (month
    // unchanged) may publish the result, so a run spanning a month rollover
    // cannot overwrite a newer refresh.
    const { data: saved, error: saveError } = await supabase
        .from("top500")
        .update({ movie: movieArr, tv: tvArr, month: month })
        .eq("id", 1)
        .eq("month", month)
        .select("id");

    if (saveError) {
        console.error("refreshTop500 save failed", saveError.message);
        await releaseClaim(supabase, month, claim);
        cooldownUntil = Date.now() + FAILURE_COOLDOWN_MS;
        return false;
    }

    if (!saved || saved.length === 0) {
        // Another refresh took over the row; discard this result.
        return false;
    }

    return true;
}

/**
 * Refreshes the cached Top 500 lists at most once per month.
 *
 * This used to be a public, unauthenticated API route that wrote to the
 * database and issued ~38 TMDb requests per call, so anyone could burn the
 * project's TMDb quota and trigger writes. It is now a server-only helper
 * called from the trivia page's getServerSideProps after the session check,
 * with a database-level claim so instances cannot race each other.
 */
export function refreshTop500(): Promise<boolean> {
    if (Date.now() < cooldownUntil) {
        return Promise.resolve(false);
    }

    if (!inFlight) {
        inFlight = runRefresh().finally(() => {
            inFlight = null;
        });
    }

    return inFlight;
}
