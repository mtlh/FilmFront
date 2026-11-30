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
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // TMDB artwork is the hot path; the letter-avatar fallback and the
    // streaming-service logos on the home page are allow-listed too.
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" },
      { protocol: "https", hostname: "eu.ui-avatars.com", pathname: "/api/**" },
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/**" },
      { protocol: "https", hostname: "ia.media-imdb.com", pathname: "/**" },
      { protocol: "https", hostname: "images.ctfassets.net", pathname: "/**" },
    ],
    // Movie posters fall back to ui-avatars' SVG output when TMDB has no art.
    // The optimiser sandboxes SVG responses, so serving them is safe.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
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
