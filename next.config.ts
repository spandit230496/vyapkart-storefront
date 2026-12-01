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
};

export default nextConfig;
