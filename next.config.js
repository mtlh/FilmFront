/** @type {import('next').NextConfig} */
const securityHeaders = [
  // Stops browsers from MIME-sniffing responses into executable types.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // The app is never meant to be framed, which blocks clickjacking.
  { key: "X-Frame-Options", value: "DENY" },
  // Do not leak full URLs (including list/quiz ids) to third parties.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Ignored on plain HTTP, enforced once the site is served over HTTPS.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  images: {
    // TMDB already serves resized artwork (w500 posters, w1280 backdrops),
    // so the optimisation proxy adds no value here — and when its quota on
    // the deployment platform is exhausted it answers every image with
    // HTTP 402, leaving posters and backdrops broken site-wide. Serve the
    // files straight from TMDB's CDN instead, with no proxy in between.
    unoptimized: true,
    // TMDB artwork is the hot path; the letter-avatar fallback is allow-listed
    // too. Brand logos used on the home page are served from /public/logos so
    // they do not depend on third-party hotlinking.
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" },
      { protocol: "https", hostname: "eu.ui-avatars.com", pathname: "/api/**" },
    ],
  },
  experimental: {
    optimizePackageImports: [
      "@formkit/auto-animate",
      "framer-motion",
      "react-toastify",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ]
  },
  async redirects() {
    return []
  },
}

module.exports = nextConfig
