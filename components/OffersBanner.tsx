"use client";

import Link from "next/link";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import { resolveFileUrl } from "@/lib/api";

/**
 * Dynamic offers carousel, fed by Vyapkart Settings → Storefront Branding →
 * Storefront Offers. Renders nothing when no active offers are configured, so
 * the home page stays clean.
 *
 * On mobile it is a horizontal snap carousel. On md+ it becomes a responsive
 * grid. The card is designed to look intentional EVEN when the external image
 * fails to load (hotlink-blocked / offline): a rich gradient + emoji layer sits
 * UNDER the image, so a failed image reveals the gradient instead of a blank
 * white box. Content is vertically centered and the card has a fixed height so
 * the hero never collapses or looks top-heavy.
 */
export default function OffersBanner() {
  const { config, loading } = useStorefrontBrand();
  const offers = config.offers || [];

  if (loading || offers.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-4">
      {/* Mobile: horizontal snap carousel. Desktop (md+): auto-fit grid so the
          cards STRETCH to fill the row — with only 2 offers, the fixed
          md:grid-cols-2 lg:grid-cols-3 reserved an empty 3rd column leaving a
          big gap (35% empty), which looked 'not responsive' on desktop. */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x md:grid md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
        {offers.map((offer, i) => {
          // Fallback gradient rotates so adjacent cards don't look identical.
          const gradients = [
            "from-meesho-pink to-purple-600",
            "from-blue-600 to-indigo-600",
            "from-emerald-500 to-teal-600",
            "from-amber-500 to-orange-600",
          ];
          const grad = gradients[i % gradients.length];
          const emojis = ["🛍️", "📱", "👗", "🏷️"];
          const emoji = emojis[i % emojis.length];
          const inner = (
            <div
              key={i}
              className="snap-start shrink-0 w-[280px] md:w-auto rounded-xl overflow-hidden bg-white border border-gray-100 shadow-sm flex flex-col h-52"
            >
              {/* Image area: gradient + emoji layer UNDER the image. If the
                  image loads it covers the gradient; if it fails (hotlink
                  blocked / offline) the gradient + emoji show instead. */}
              <div className="relative w-full h-2/3 overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${grad} flex items-center justify-center`}>
                  <span className="text-5xl drop-shadow-lg">{emoji}</span>
                </div>
                {offer.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveFileUrl(offer.image)}
                    alt={offer.title}
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>
              <div className="p-3 flex flex-col gap-1 flex-1 justify-center">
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
            <Link key={i} href={offer.link} className="md:block">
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
