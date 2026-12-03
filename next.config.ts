import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Client-driven storefront: disable cache components so dynamic pages
     (product detail, search, cart) render with runtime data without
     build-time param validation. */
  cacheComponents: false,
  /* The backend API host is injected from env (NEXT_PUBLIC_API_URL) and is
     NEVER hardcoded. The storefront proxies /api/* to that host so the
     browser stays same-origin (cookies/CSRF work without CORS). */
  async rewrites() {
    const target = process.env.NEXT_PUBLIC_API_URL || "";
    if (!target) return [];
    const clean = target.replace(/\/+$/, "");
    return [
      { source: "/api/:path*", destination: `${clean}/api/:path*` },
      { source: "/files/:path*", destination: `${clean}/files/:path*` },
      { source: "/assets/:path*", destination: `${clean}/assets/:path*` },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /* HTML pages should revalidate (not cache for a year) so a rebuild
     propagates to browsers quickly. Without this, a browser that cached
     the OLD /account HTML keeps requesting OLD chunk names (stale bundle),
     while /_next/static chunks are immutable (content-hashed) — a stale
     page shows old UI (e.g. "© 2024 Yapkart", two OTP buttons) and old
     POSTs fail because the backend changed. Static chunks stay immutable
     (they're content-hashed); only HTML gets a short revalidation window. */
  async headers() {
    return [
      {
        // Match all HTML-ish routes (documents), not /_next/static.
        source: "/((?!_next/static|_next/image|favicon|files|assets|api).*)",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
    ];
  },
};

export default nextConfig;
