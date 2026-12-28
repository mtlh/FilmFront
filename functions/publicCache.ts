type CacheContext = {
    res?: { setHeader(name: string, value: string): void };
};

/**
 * Make an anonymous response CDN-cacheable on Vercel.
 *
 * Public catalogue pages are identical for every logged-out visitor, so the
 * CDN can serve them for an hour (and serve stale for a day while it
 * revalidates) instead of invoking a function on every hit. Logged-in
 * responses keep Next's default `private, no-store` and are never stored,
 * and the per-user bits (Nav account, watchlist/rating state) are refreshed
 * client-side, so a logged-in visitor served a cached anonymous page still
 * sees their own state. Do not add `Vary: Cookie`: Vercel refuses to cache
 * responses that vary by cookie at all.
 */
export function setPublicCacheHeaders(ctx: CacheContext, session: unknown, sMaxAge = 3600) {
    if (session || !ctx.res) return;
    ctx.res.setHeader(
        "Cache-Control",
        `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=86400`
    );
}
