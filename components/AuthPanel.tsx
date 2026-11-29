import dynamic from "next/dynamic";

/**
 * Supabase's auth UI (and its generated styles) is only needed by signed-out
 * visitors. Loading it after hydration keeps it out of the route's critical
 * JS on every page that guards an action behind a login.
 */
const AuthPanel = dynamic(() => import("./AuthForm"), {
  ssr: false,
  loading: () => (
    <p className="py-6 text-center text-lg text-black">Loading sign in…</p>
  ),
});

export default AuthPanel;
