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
  poweredByHeader: false,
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
