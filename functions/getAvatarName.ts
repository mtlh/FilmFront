import { createPagesBrowserClient } from "@supabase/auth-helpers-nextjs";
import { Session, SupabaseClient } from "@supabase/supabase-js"

const EMPTY = { username: '', avatar: '' };

export async function getAvatarName (session: Session | null, supabase?: SupabaseClient) {
    if (!session?.user) return EMPTY;

    // Reuse the request-scoped server client when the caller has one; creating
    // a browser client on the server loses the request's auth cookies.
    const client = supabase ?? createPagesBrowserClient();
    const { data, error } = await client
        .from('user_nicknames')
        .select('nickname, avatar')
        .eq('userid', session.user.id)
        .maybeSingle();

    if (error || !data) return EMPTY;

    return { username: data.nickname ?? '', avatar: data.avatar ?? '' };
}
