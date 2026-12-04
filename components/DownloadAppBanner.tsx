"use client";

import { useState } from "react";
import Link from "next/link";
import { useStorefrontBrand } from "@/lib/storefront-brand";

/**
 * Slim "Download the app" banner shown at the very top of the storefront.
 * Visibility is controlled by Vyapkart Settings → Storefront Branding →
 * Download App Banner → "Show Download App Banner" checkbox. When the checkbox
 * is OFF the banner renders nothing. The text/link are also editable there.
 */
export default function DownloadAppBanner() {
  const { config, loading } = useStorefrontBrand();
  const [dismissed, setDismissed] = useState(false);

  // Only render when the admin enabled it (and it wasn't dismissed).
  if (loading || dismissed || !config.show_download_app_banner) return null;

  const text = config.download_app_text || "Get the app";
  const link = config.download_app_link || "";

  const inner = (
    <div className="flex items-center gap-3 px-4 sm:px-6 py-2">
      {/* App icon */}
      <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/20 shrink-0">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="7" y="2" width="10" height="20" rx="2" />
          <path d="M11 18h2" />
        </svg>
      </div>
      <span className="text-sm font-semibold text-white truncate">{text}</span>
      {link && (
        <span className="ml-auto hidden sm:inline text-xs font-bold text-white bg-white/20 px-3 py-1 rounded-full">
          Get it now
        </span>
      )}
      {/* Dismiss */}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setDismissed(true)}
        className="ml-auto sm:ml-3 shrink-0 text-white/80 hover:text-white p-1"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );

  return (
    <div className="bg-meesho-pink">
      <div className="max-w-6xl mx-auto">
        {link ? (
          <Link href={link} className="block hover:bg-meesho-pink-bright transition-colors">
            {inner}
          </Link>
        ) : (
          inner
        )}
      </div>
    </div>
  );
}
