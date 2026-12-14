import { createBrowserClient, createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { stringifySetCookie } from 'cookie'

type ServerCookieContext = {
    req: { cookies: { [key: string]: string | undefined } }
    res: { setHeader(name: string, value: string | string[]): void }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string

export function createSupabaseBrowserClient() {
    return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

export function createSupabaseAnonClient(): SupabaseClient {
    return createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
        },
    })
}

export function createSupabaseServerClient(ctx: ServerCookieContext) {
    return createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
            getAll() {
                return Object.entries(ctx.req.cookies).map(([name, value]) => ({
                    name,
                    value: value ?? '',
                }))
            },
            setAll(cookiesToSet, headers) {
                ctx.res.setHeader(
                    'Set-Cookie',
                    cookiesToSet.map(({ name, value, options }) =>
                        stringifySetCookie({ name, value, ...options })
                    )
                )

                Object.entries(headers).forEach(([name, value]) =>
                    ctx.res.setHeader(name, value)
                )
            },
        },
    })
}
