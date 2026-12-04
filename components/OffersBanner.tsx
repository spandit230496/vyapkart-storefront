"use client";

import Link from "next/link";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import { resolveFileUrl } from "@/lib/api";

/**
 * Dynamic offers carousel, fed by Vyapkart Settings → Storefront Branding →
 * Storefront Offers. Renders nothing when no active offers are configured, so
 * the home page stays clean.
 */
export default function OffersBanner() {
  const { config, loading } = useStorefrontBrand();
  const offers = config.offers || [];

  if (loading || offers.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-4">
      {/* Mobile: horizontal snap carousel. Desktop (md+): responsive grid so
          the cards fill the row instead of leaving a big empty gap. */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x md:grid md:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer, i) => {
          const inner = (
            <div
              key={i}
              className="snap-start shrink-0 w-[280px] md:w-auto rounded-xl overflow-hidden bg-white border border-gray-100 shadow-sm flex flex-col"
            >
              {offer.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveFileUrl(offer.image)}
                  alt={offer.title}
                  className="w-full h-36 object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-36 bg-gradient-to-r from-meesho-pink/20 to-purple-100 flex items-center justify-center">
                  <span className="text-4xl">🏷️</span>
                </div>
              )}
              <div className="p-3 flex flex-col gap-1">
                {offer.discount_label && (
                  <span className="self-start text-[11px] font-bold text-white bg-meesho-pink px-2 py-0.5 rounded-full">
                    {offer.discount_label}
                  </span>
                )}
                <div className="font-bold text-sm text-gray-900 leading-tight">{offer.title}</div>
                {offer.subtitle && <div className="text-xs text-gray-500">{offer.subtitle}</div>}
              </div>
            </div>
          );
          return offer.link ? (
            <Link key={i} href={offer.link}>
              {inner}
            </Link>
          ) : (
            inner
          );
        })}
      </div>
    </section>
  );
}
