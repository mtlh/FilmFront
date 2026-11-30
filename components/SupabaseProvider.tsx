import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createSupabaseBrowserClient } from '../functions/supabaseClient'

type SupabaseContextValue = {
    supabase: SupabaseClient
    session: Session | null
}

const SupabaseContext = createContext<SupabaseContextValue | null>(null)

export function SupabaseProvider({
    children,
    initialSession,
}: {
    children: ReactNode
    initialSession?: Session | null
}) {
    const [supabase] = useState(() => createSupabaseBrowserClient())
    const [session, setSession] = useState<Session | null>(initialSession ?? null)

    useEffect(() => {
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session)
        })

        return () => subscription.unsubscribe()
    }, [supabase])

    const value = useMemo(() => ({ supabase, session }), [supabase, session])

    return (
        <SupabaseContext.Provider value={value}>
            {children}
        </SupabaseContext.Provider>
    )
}

export function useSupabaseClient() {
    const context = useContext(SupabaseContext)

    if (!context) {
        throw new Error('useSupabaseClient must be used inside a SupabaseProvider')
    }

    return context.supabase
}

export function useSession() {
    return useContext(SupabaseContext)?.session ?? null
}
