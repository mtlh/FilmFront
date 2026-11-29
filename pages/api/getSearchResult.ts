import { NextApiRequest, NextApiResponse } from "next";

const ALLOWED_TYPES = new Set(["movie", "tv", "person", "multi"]);
const MAX_TERM_LENGTH = 200;

export default async function getSearchResult(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        res.status(405).json({ message: "Method not allowed" });
        return;
    }

    const rawType = Array.isArray(req.query.type) ? req.query.type[0] : req.query.type;
    const rawTerm = Array.isArray(req.query.searchterm) ? req.query.searchterm[0] : req.query.searchterm;

    if (typeof rawType !== "string" || !ALLOWED_TYPES.has(rawType)) {
        res.status(400).json({ message: "Invalid search type" });
        return;
    }

    if (typeof rawTerm !== "string" || rawTerm.trim().length === 0 || rawTerm.length > MAX_TERM_LENGTH) {
        res.status(400).json({ message: "Invalid search term" });
        return;
    }

    const apiKey = process.env.TMDB_APIKEY || process.env.NEXT_PUBLIC_APIKEY;
    if (!apiKey) {
        console.error("getSearchResult is missing the TMDB API key");
        res.status(500).json({ message: "Search is unavailable" });
        return;
    }

    const params = new URLSearchParams({
        query: rawTerm.trim(),
        language: "en-US",
        include_adult: "false",
        api_key: apiKey,
    });

    try {
        const response = await fetch(`https://api.themoviedb.org/3/search/${rawType}?${params.toString()}`, {
            signal: AbortSignal.timeout(8000),
        });

        if (!response.ok) {
            res.status(502).json({ message: "Search is unavailable" });
            return;
        }

        const movie = await response.json();
        res.status(200).json({ result: movie });
    } catch {
        res.status(502).json({ message: "Search is unavailable" });
    }
}
