"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getCategories, getProducts, getDefaultAddress, getHomeSections, resolveFileUrl, type Category, type Product, type Address, type HomeSections } from "@/lib/api";
import ProductGrid from "@/components/ProductGrid";
import OffersBanner from "@/components/OffersBanner";
import HomeBanner from "@/components/HomeBanner";
import WholesaleVendors from "@/components/WholesaleVendors";
import DownloadAppBanner from "@/components/DownloadAppBanner";
import HomeSection from "@/components/HomeSection";
import { useStorefrontBrand } from "@/lib/storefront-brand";

const CATEGORY_EMOJI: Record<string, string> = {
  Fashion: "👗",
  Electronics: "📱",
  "Home & Living": "🛋️",
  Beauty: "💄",
  "Baby & Kids": "🧸",
  Sports: "🏏",
  Grocery: "🛒",
  Jewellery: "💍",
  Footwear: "👟",
  "Handbags & Luggage": "👜",
  "Bags & Luggage": "👜",
  "Clothing & Accessories": "👕",
};

// Meesho-style uniform category tiles: all-light circles with the image/emoji inside,
// clean grey label below. No rainbow cycling (user: "Tiles not looking good").
const CATEGORY_COLORS = ["#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6", "#F5F5F6"];

export default function HomePage() {
  const { config } = useStorefrontBrand();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sections, setSections] = useState<HomeSections | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deliverTo, setDeliverTo] = useState<Address | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([getCategories(), getProducts({ limit: 40 }), getHomeSections(8)])
      .then(([cat, prod, sec]) => {
        if (!alive) return;
        setCategories(cat.categories || []);
        setProducts(prod.products || []);
        setSections(sec);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    // Show "Delivering to" if the customer has a default address.
    getDefaultAddress()
      .then((r) => alive && setDeliverTo(r.address))
      .catch(() => alive && setDeliverTo(null));
    return () => {
      alive = false;
    };
  }, []);

  const topCategories = useMemo(() => categories.slice(0, 10), [categories]);

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">📡</div>
        <h1 className="text-xl font-bold mb-2">Couldn&apos;t reach the store</h1>
        <p className="text-gray-500 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Download app banner (top) — Vyapkart Settings → Download App Banner */}
      <DownloadAppBanner />

      {/* Category strip (Meesho: horizontally scrolling pills) */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-3 lg:px-6 py-3">
          {loading ? (
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 shrink-0">
                  <div className="w-14 h-14 rounded-full bg-gray-100 animate-pulse" />
                  <div className="w-16 h-3 bg-gray-100 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : topCategories.length ? (
            <div className="flex gap-5 overflow-x-auto no-scrollbar px-1">
              {topCategories.map((c, i) => (
                <Link key={c.name} href={`/category/${encodeURIComponent(c.name)}`} className="flex flex-col items-center gap-1.5 shrink-0 group w-[72px]">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center text-2xl group-hover:scale-105 transition-transform border border-gray-100"
                    style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                  >
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveFileUrl(c.image)} alt={c.category_name} className="w-14 h-14 rounded-full object-cover" />
                    ) : (
                      <span className="text-[22px]">{CATEGORY_EMOJI[c.category_name] || "🛍️"}</span>
                    )}
                  </div>
                  <span className="text-[11px] leading-tight text-gray-600 text-center line-clamp-2 w-full">{c.category_name}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex gap-5">
              {["Fashion", "Electronics", "Home", "Beauty", "Sports"].map((n, i) => (
                <div key={n} className="flex flex-col items-center gap-1.5 shrink-0 w-[72px]">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center text-2xl"
                    style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                  >
                    {CATEGORY_EMOJI[n] || "🛍️"}
                  </div>
                  <span className="text-[11px] leading-tight text-gray-700 text-center line-clamp-2 w-full">{n}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Home page promo banner (Vyapkart Settings → Home Page Banner) */}
      <HomeBanner />

      {/* Dynamic offers carousel (Vyapkart Settings → Storefront Branding) */}
      <OffersBanner />

      {/* Delivering to — Meesho exact design: red pin, grey label, bold address, red Change */}
      {deliverTo && (
        <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-3">
          <Link href="/addresses" className="flex items-center gap-2.5 bg-white border border-gray-100 rounded-lg px-3 py-2.5 hover:border-meesho-pink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="shrink-0">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#7d58ba" />
              <circle cx="12" cy="9" r="2.5" fill="#fff" />
            </svg>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] text-gray-500 leading-tight">Delivering to</div>
              <div className="text-[13px] font-bold text-gray-900 truncate">
                {deliverTo.full_name}, {deliverTo.address}, {deliverTo.city}
              </div>
            </div>
            <span className="text-xs font-semibold text-meesho-pink shrink-0">Change</span>
          </Link>
        </section>
      )}

      {/* Promo / benefit strip — editable via Vyapkart Settings → Service Perks */}
      {config.perks && config.perks.length > 0 && (
        <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {config.perks.map((b, i) => (
              <div key={i} className={`${b.bg_color || "bg-white"} rounded-xl p-4 flex items-center gap-3 border border-black/5`}>
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0"
                  style={{ backgroundColor: b.icon_color || "#7d58ba" }}
                >
                  <span className="drop-shadow">{b.emoji || "✨"}</span>
                </span>
                <div>
                  <div className="font-bold text-sm leading-tight text-gray-900">{b.title}</div>
                  <div className="text-xs text-gray-500">{b.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Homepage wholesale vendors section (Vyapkart Settings → Storefront Branding) */}
      <WholesaleVendors />

      {/* Curated product sections — same card theme as the main grid.
          Hidden entirely when Vyapkart Settings → Curated Sections → Show Curated Sections is off. */}
      {config.show_home_sections && (
        <>
          <HomeSection title="Top Products" icon="⭐" products={sections?.top_products || []} href="/search?section=top" />
          <HomeSection title="New Arrivals" icon="🆕" products={sections?.new_arrivals || []} href="/search?section=new" />
          <HomeSection title="Best Sellers" icon="🔥" products={sections?.best_sellers || []} href="/search?section=best" />
        </>
      )}

      {/* Product grid */}
      <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-gray-900">Products for you</h2>
          <span className="text-xs text-gray-500">{loading ? "Loading…" : `${products.length} items`}</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-white border border-gray-100 rounded-lg overflow-hidden">
                <div className="aspect-square bg-gray-100 animate-pulse" />
                <div className="p-2 space-y-2">
                  <div className="h-4 w-1/2 bg-gray-100 rounded animate-pulse" />
                  <div className="h-3 w-3/4 bg-gray-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length ? (
          <ProductGrid showFilters filterVariant="bar" limit={40} />
        ) : (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">🛍️</div>
            <p>No products yet. Vendors can add products from the Vendor Portal.</p>
          </div>
        )}
      </section>
    </div>
  );
}
