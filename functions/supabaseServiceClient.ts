import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseAnonClient } from './supabaseClient';

let warnedMissingKey = false;

/**
 * Server-only Supabase client using the service-role key.
 *
 * The service role bypasses Row-Level Security, so this must only be used
 * for the server-side cache tables (top500, store_api, itemresponse) and
 * for reading a shared list by id on the server. It must never be imported
 * by client components and the key must never be exposed as a
 * NEXT_PUBLIC_* variable or shipped to the browser.
 *
 * If SUPABASE_SERVICE_ROLE_KEY is not configured this falls back to the
 * anon client. Under the RLS policies in
 * supabase/migrations/20261215000000_enable_rls_policies.sql that fallback
 * fails closed (anon has no access to those tables): writes are denied and
 * reads return nothing, so pages degrade to fetching from TMDB instead of
 * exposing data.
 */
export function createSupabaseServiceRoleClient(): SupabaseClient {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceRoleKey) {
        if (!warnedMissingKey) {
            warnedMissingKey = true;
            console.error(
                'SUPABASE_SERVICE_ROLE_KEY is not set; server-side cache access will fail closed under RLS. ' +
                'Set it in the server environment (never as a NEXT_PUBLIC_ variable).'
            );
        }
        return createSupabaseAnonClient();
    }

    return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, serviceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
        },
    });
}
