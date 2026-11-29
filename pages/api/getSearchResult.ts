import { NextApiRequest, NextApiResponse } from "next";
import { tmdb } from "../../functions/tmdb";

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

    try {
        // Search changes fast: one minute in the data cache. The client-visible
        // result can safely be reused by the CDN for a few more minutes.
        const movie = await tmdb(`search/${rawType}`, { query: rawTerm.trim(), include_adult: false }, 60);

        res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
        res.status(200).json({ result: movie });
    } catch {
        res.status(502).json({ message: "Search is unavailable" });
    }
}
