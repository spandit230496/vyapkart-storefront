"use client";

import { useEffect } from "react";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import { resolveFileUrl } from "@/lib/api";

/**
 * Updates the browser favicon from the admin-configured Storefront favicon
 * (Vyapkart Settings → Storefront Branding → Favicon). Falls back to the
 * bundled favicon if none is set. Renders nothing — this is a side-effect only.
 */
export default function DynamicFavicon() {
  const { config } = useStorefrontBrand();

  useEffect(() => {
    if (!config.favicon) return;
    const href = resolveFileUrl(config.favicon);
    if (!href) return;
    // Update every favicon-related <link> so the tab icon reflects the brand.
    document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach((el) => {
      el.setAttribute("href", href);
    });
  }, [config.favicon]);

  return null;
}
