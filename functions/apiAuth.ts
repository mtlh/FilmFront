import { createPagesServerClient } from "@supabase/auth-helpers-nextjs";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextApiRequest, NextApiResponse } from "next";

export type AuthContext = {
    supabase: SupabaseClient;
    userId: string;
};

/** Media types the UI can rate or watchlist. */
export const ITEM_TYPES = new Set(["movie", "tv", "person", "collection"]);

/**
 * Authenticates an API route with the Supabase session cookies.
 *
 * The user id always comes from the verified session. Callers must never use a
 * `userid` supplied by the client to decide who owns a record.
 */
export async function requireUser(req: NextApiRequest, res: NextApiResponse): Promise<AuthContext | null> {
    const supabase = createPagesServerClient({ req, res });
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        res.status(401).json({ message: "Unauthorized" });
        return null;
    }

    return { supabase, userId: data.user.id };
}

/**
 * Guard for state-changing endpoints.
 *
 * Mutations must be POST requests with a JSON content type. A cross-site HTML
 * form cannot send that combination, and a cross-origin fetch would require a
 * CORS preflight that these routes never grant, so a stolen session cookie
 * cannot be replayed for CSRF.
 */
export async function requireMutation(req: NextApiRequest, res: NextApiResponse): Promise<AuthContext | null> {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        res.status(405).json({ message: "Method not allowed" });
        return null;
    }

    const contentType = req.headers["content-type"] ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
        res.status(415).json({ message: "Unsupported media type" });
        return null;
    }

    return requireUser(req, res);
}

function firstValue(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

/** Required, trimmed string parameter. Returns null when empty or too long. */
export function stringParam(value: string | string[] | undefined, maxLength: number): string | null {
    const raw = firstValue(value);
    if (typeof raw !== "string") return null;

    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > maxLength) return null;

    return trimmed;
}

/** Optional text parameter, trimmed and truncated to `maxLength`. */
export function textParam(value: string | string[] | undefined, maxLength: number): string {
    const raw = firstValue(value);
    if (typeof raw !== "string") return "";

    return raw.trim().slice(0, maxLength);
}

/** Optional raw string parameter, or null when the value is too long. */
export function boundedParam(value: string | string[] | undefined, maxLength: number): string | null {
    const raw = firstValue(value);
    if (typeof raw !== "string") return "";

    return raw.length > maxLength ? null : raw;
}

/** Required numeric parameter within an inclusive range, or null. */
export function numberParam(value: string | string[] | undefined, min: number, max: number): number | null {
    const raw = firstValue(value);
    if (typeof raw !== "string" || raw.trim() === "") return null;

    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;

    return parsed;
}

/** Only absolute http(s) URLs are accepted, which keeps stored images safe to render. */
export function isHttpUrl(value: string): boolean {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}
