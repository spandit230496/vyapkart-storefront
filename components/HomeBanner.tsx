"use client";

import Link from "next/link";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import { resolveFileUrl } from "@/lib/api";

/**
 * Home-page promo banner (e.g. "Electronics Fest"). Visibility, title, subtitle,
 * image and link are editable in Vyapkart Settings → Storefront Branding →
 * Home Page Banner. Renders nothing when disabled (show_home_banner off) or
 * when no title/subtitle is set.
 */
export default function HomeBanner() {
  const { config, loading } = useStorefrontBrand();

  if (loading || !config.show_home_banner) return null;
  const title = config.home_banner_title || "";
  const subtitle = config.home_banner_subtitle || "";
  const image = config.home_banner_image;
  const link = config.home_banner_link || "";
  if (!title && !subtitle && !image) return null;

  const inner = (
    <div className="relative rounded-xl overflow-hidden bg-gradient-to-r from-meesho-pink to-purple-600 text-white">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolveFileUrl(image)}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
      )}
      {/* Decorative blurred blobs fill the right side on desktop so the
          banner doesn't look empty */}
      <div className="absolute -right-20 -top-20 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none hidden md:block" />
      <div className="absolute right-24 -bottom-24 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none hidden md:block" />
      <div className="relative px-5 sm:px-8 py-6 sm:py-8 md:py-12 md:max-w-3xl md:mx-auto md:text-center">
        <span className="inline-block text-[11px] font-bold bg-white/20 px-2.5 py-1 rounded-full mb-2">
          Limited time
        </span>
        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold leading-tight">{title}</h2>
        {subtitle && <p className="text-sm sm:text-base text-white/85 mt-1 md:mt-2">{subtitle}</p>}
        <span className="inline-flex items-center gap-1 mt-4 text-xs font-bold bg-white text-meesho-pink px-4 py-2 rounded-full">
          Shop now
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </span>
      </div>
    </div>
  );

  return (
    <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-4">
      {link ? (
        <Link href={link} className="block hover:opacity-95 transition-opacity">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </section>
  );
}
