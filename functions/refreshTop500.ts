import { createPagesBrowserClient } from "@supabase/auth-helpers-nextjs";

const BASE_IMG = "https://image.tmdb.org/t/p/w500";
const MAX_PAGES = 19;
const FETCH_TIMEOUT_MS = 10_000;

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

async function tmdbPage(path: string, apiKey: string) {
    const response = await fetch(`https://api.themoviedb.org/3${path}&api_key=${encodeURIComponent(apiKey)}`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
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

async function runRefresh(): Promise<boolean> {
    const apiKey = process.env.TMDB_APIKEY || process.env.NEXT_PUBLIC_APIKEY;
    if (!apiKey) {
        console.error("refreshTop500 is missing the TMDB API key");
        return false;
    }

    const supabase = createPagesBrowserClient();
    const month = currentMonth();

    const { data, error } = await supabase.from("top500").select("id").eq("month", month).limit(1);
    if (error) {
        console.error("refreshTop500 lookup failed", error.message);
        return false;
    }

    if (data && data.length > 0) {
        return false;
    }

    const movieArr: (string | number | number[])[][] = [];
    const tvArr: (string | number | number[])[][] = [];

    try {
        // Fetch all pages concurrently so a refresh fits in an SSR function's
        // time budget; results are consumed in page order to keep the lists
        // consistent with the previous implementation.
        const pages = Array.from({ length: MAX_PAGES }, (_, index) => index + 1);
        const pageResults = await Promise.all(
            pages.map(async (counter) => {
                const [moviePage, tvPage] = await Promise.all([
                    tmdbPage(`/movie/top_rated?page=${counter}&language=en-US&include_adult=false`, apiKey),
                    tmdbPage(`/tv/top_rated?page=${counter}&language=en-US&include_adult=false`, apiKey),
                ]);

                return { moviePage, tvPage };
            })
        );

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
        console.error("refreshTop500 fetch failed", error instanceof Error ? error.message : error);
        return false;
    }

    const { error: saveError } = await supabase
        .from("top500")
        .upsert({ id: 1, movie: movieArr, tv: tvArr, month: month }, { onConflict: "id" });

    if (saveError) {
        console.error("refreshTop500 save failed", saveError.message);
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
 * called from the trivia page's getServerSideProps.
 */
export function refreshTop500(): Promise<boolean> {
    if (!inFlight) {
        inFlight = runRefresh().finally(() => {
            inFlight = null;
        });
    }

    return inFlight;
}
