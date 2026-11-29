type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue>;

/**
 * Resolves the origin for our API routes.
 *
 * Browser calls can be same-origin. Server-side calls (getServerSideProps)
 * cannot use a relative URL, so fall back to the deployment host Vercel
 * exposes before giving up.
 */
function resolveBase() {
  const configured = process.env.NEXT_PUBLIC_BASEURL;
  if (configured) return configured;

  if (typeof window === "undefined") {
    const host = process.env.VERCEL_URL ?? process.env.VERCEL_BRANCH_URL;
    if (host) return `https://${host}/`;
    if (process.env.NODE_ENV === "development") return "http://localhost:3009/";
  }

  return "/";
}

/** Builds an absolute (or same-origin) URL for one of our API routes. */
export function apiUrl(path: string, params?: QueryParams) {
  const base = resolveBase().replace(/\/?$/, "/");
  const url = base + path.replace(/^\//, "");

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) search.append(key, String(value));
  }

  const query = search.toString();
  return query ? `${url}?${query}` : url;
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  params?: QueryParams
): Promise<T | null> {
  const url = apiUrl(path, params);

  try {
    const response = await fetch(url, { method });
    if (!response.ok) {
      console.warn(`[api] ${method} ${url} responded ${response.status}`);
      return null;
    }

    const body = await response.text();
    if (!body) return null;

    try {
      return JSON.parse(body) as T;
    } catch (error) {
      console.warn(`[api] ${method} ${url} returned invalid JSON`, error);
      return null;
    }
  } catch (error) {
    console.warn(`[api] ${method} ${url} failed`, error);
    return null;
  }
}

/**
 * Minimal helpers for the app's own JSON endpoints.
 *
 * Replaces axios on the client (~13 kB gzipped). Mutations are POST so the
 * server can derive the user from the session cookie instead of trusting a
 * user id supplied by the browser.
 */
export function apiGet<T = unknown>(path: string, params?: QueryParams) {
  return request<T>("GET", path, params);
}

export function apiPost<T = unknown>(path: string, params?: QueryParams) {
  return request<T>("POST", path, params);
}
