/**
 * Trim raw TMDB payloads down to the fields the pages actually render
 * before they become page props.
 *
 * Props are serialized into the HTML (`__NEXT_DATA__`) and into the
 * `_next/data` JSON used for client-side navigation, so every unused
 * field is transferred from Compute to the CDN on each cache miss.
 * Combined-credit payloads are the worst offenders: hundreds of entries
 * carrying ~20 fields each when the templates read about six.
 */

function pick(obj: any, keys: string[]): any {
    if (!obj || typeof obj !== "object") return obj;
    const out: Record<string, any> = {};
    for (const k of keys) if (k in obj) out[k] = obj[k];
    return out;
}

function mapPick(arr: any, keys: string[]): any {
    return Array.isArray(arr) ? arr.map((o) => pick(o, keys)) : arr;
}

const MAIN_FIELDS = [
    "id", "title", "name", "backdrop_path", "poster_path", "imdb_id",
    "revenue", "status", "release_date", "runtime",
    "number_of_episodes", "number_of_seasons", "vote_average",
    "original_language", "tagline", "overview", "homepage",
];

function slimMain(main: any): any {
    if (!main || typeof main !== "object") return main;
    const out = pick(main, MAIN_FIELDS);
    if (Array.isArray(main.genres)) out.genres = mapPick(main.genres, ["id", "name"]);
    if (main.belongs_to_collection) {
        out.belongs_to_collection = pick(main.belongs_to_collection, ["id", "name", "poster_path"]);
    }
    return out;
}

function slimLanguages(response: any): any {
    // Stored shape is a DB row ({ created_at, content: [...] }); the fresh
    // TMDB fetch shape is the array itself. Hero only reads `.content`
    // entries' iso_639_1/english_name, so preserve whichever shape arrived.
    if (Array.isArray(response)) return mapPick(response, ["iso_639_1", "english_name"]);
    if (response && Array.isArray(response.content)) {
        return { ...response, content: mapPick(response.content, ["iso_639_1", "english_name"]) };
    }
    return response;
}

/** Movie/TV detail payloads: main, credits, recommendations, videos, languages. */
export function slimMovieTvProps(main: any, credits: any, recommend: any, videos: any, response: any) {
    return {
        main: slimMain(main),
        credits: {
            cast: mapPick(credits?.cast, ["original_name", "popularity", "profile_path", "character", "id"]),
            crew: mapPick(credits?.crew, ["original_name", "popularity", "profile_path", "job", "id"]),
        },
        recommend: { results: mapPick(recommend?.results, ["title", "name", "popularity", "poster_path", "id", "media_type"]) },
        videos: { results: mapPick(videos?.results, ["name", "key", "site", "official"]) },
        response: slimLanguages(response),
    };
}

/** Person detail payloads: main + combined credits. */
export function slimPersonProps(main: any, credits: any) {
    return {
        main: pick(main, ["id", "name", "profile_path", "imdb_id", "birthday", "place_of_birth", "biography", "known_for_department"]),
        credits: {
            cast: mapPick(credits?.cast, ["name", "title", "popularity", "poster_path", "character", "job", "id"]),
            crew: mapPick(credits?.crew, ["name", "title", "popularity", "poster_path", "character", "job", "id"]),
        },
    };
}
