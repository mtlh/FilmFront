import { createPagesBrowserClient } from "@supabase/auth-helpers-nextjs";
import { Session, SupabaseClient } from "@supabase/supabase-js"

export async function getProfileStats(session: Session | null, supabase?: SupabaseClient) {
    const client = supabase ?? createPagesBrowserClient();
    const userid = session?.user.id;

    // The four counts are independent; issue them together.
    const [list, watchlist, rating, trivia] = await Promise.all([
        client.from('listcontent').select().eq('userid', userid),
        client.from('watchlist').select().eq('userid', userid),
        client.from('rating').select().eq('userid', userid),
        client.from('trivia_scores').select().eq('userid', userid),
    ]);

    const triva_result = trivia?.data?.length
        ? parseFloat(trivia.data[0]?.overall_percent).toFixed(0)
        : 0;

    return {
        lists: list?.data?.length,
        watchlist: watchlist?.data?.length,
        rating: rating?.data?.length,
        trivia: triva_result,
    };
}
