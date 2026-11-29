/** @type {import('next').NextConfig} */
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
};

module.exports = nextConfig;
