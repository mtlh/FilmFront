import { useEffect, useState } from 'react';
import { useSession, useSupabaseClient } from './SupabaseProvider';

/**
 * Watchlist/rating state for the signed-in visitor.
 *
 * Seeded from the server props (correct on a fresh logged-in render, and
 * `false`/`false` on a CDN-cached anonymous render), then refreshed from
 * Supabase once the client session is known so a cached page still shows
 * the visitor's own watchlist/rating state.
 */
export function useWatchlistRating(itemid: any, type: string, initialWatchlist: any, initialRating: any) {
    const session = useSession();
    const supabase = useSupabaseClient();
    const [watchlist_bool, setWatchlistBool] = useState(initialWatchlist);
    const [rating_bool, setRatingBool] = useState(initialRating);
    const userid = session?.user?.id;

    useEffect(() => {
        if (!userid) return;
        let active = true;
        (async () => {
            const [watchlist, rating] = await Promise.all([
                supabase.from('watchlist').select().eq("itemid", itemid).eq("userid", userid).eq("type", type),
                supabase.from('rating').select().eq("itemid", itemid).eq("userid", userid).eq("type", type),
            ]);
            if (!active) return;
            setWatchlistBool((watchlist.data?.length ?? 0) > 0);
            if (rating.data?.length) setRatingBool(rating.data[0]);
        })();
        return () => { active = false; };
    }, [userid, itemid, type, supabase]);

    return { watchlist_bool, rating_bool };
}
