"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getWholesaleProducts, getCategories, resolveFileUrl, type WholesaleProduct, type Category } from "@/lib/api";
import { formatINR } from "@/lib/format";
import GetBestPriceModal from "@/components/GetBestPriceModal";

const PAGE_SIZE = 30;

function WhatsAppIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.83 14.12c-.25.7-1.45 1.33-2.02 1.42-.52.08-1.17.11-1.89-.12-.44-.14-1-.32-1.72-.63-3.02-1.3-4.99-4.34-5.14-4.54-.15-.2-1.23-1.63-1.23-3.11 0-1.48.78-2.21 1.05-2.51.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.53.25.6.85 2.07.92 2.22.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.53-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.72-.18 1.42z" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
function ChatIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function WholesaleCard({ p, onBestPrice }: { p: WholesaleProduct; onBestPrice: (p: WholesaleProduct) => void }) {
  const specs: { k: string; v: string }[] = [];
  if (p.sku) specs.push({ k: "SKU", v: p.sku });
  if (p.category) specs.push({ k: "Category", v: p.category });
  if (p.wholesale_moq > 0) specs.push({ k: "MOQ", v: `${p.wholesale_moq} units` });
  specs.push({ k: "Stock", v: `${Math.round(p.stock_qty)} units` });

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      {/* Image + main info */}
      <div className="p-3 flex gap-3">
        <Link href={`/product/${p.name}`} className="w-24 h-24 rounded overflow-hidden bg-gray-100 shrink-0">
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveFileUrl(p.image)} alt={p.product_name} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300 text-2xl">🛍️</div>
          )}
        </Link>
        <div className="flex-1 min-w-0">
          <Link href={`/product/${p.name}`} className="text-sm font-semibold text-gray-900 line-clamp-2 hover:text-meesho-pink">
            {p.product_name}
          </Link>
          {/* Wholesale price (per unit) + MOQ note */}
          <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-lg font-bold text-gray-900">{formatINR(p.wholesale_price)}</span>
            <span className="text-xs text-gray-500">/ unit</span>
            {p.wholesale_moq > 0 && <span className="text-[10px] text-gray-500">(MOQ {p.wholesale_moq})</span>}
          </div>
          {/* Spec chips (material / thickness style) */}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {specs.map((s) => (
              <span key={s.k} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                {s.k}: {s.v}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Seller row */}
      <div className="px-3 pb-2">
        <div className="flex items-center gap-1.5 text-[11px] text-gray-600">
          <span className="font-semibold text-gray-800 truncate">{p.vendor_name}</span>
          <span className="text-gray-400">•</span>
          <span className="truncate">{p.vendor_location || "India"}</span>
          {(p.vendor_years ?? 0) > 0 && (
            <>
              <span className="text-gray-400">•</span>
              <span>{p.vendor_years} yrs</span>
            </>
          )}
        </div>
      </div>

      {/* Action buttons — IndiaMART style */}
      <div className="grid grid-cols-3 gap-1.5 px-3 pb-3">
        <button
          type="button"
          onClick={() => onBestPrice(p)}
          className="flex items-center justify-center gap-1 py-2 rounded text-[11px] font-semibold bg-meesho-pink/10 text-meesho-pink border border-meesho-pink/30 hover:bg-meesho-pink/20"
        >
          <ChatIcon /> Best Price
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`Hi, I'm interested in ${p.product_name} (${formatINR(p.wholesale_price)}/unit).`)}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1 py-2 rounded text-[11px] font-semibold text-green-700 border border-green-300 hover:bg-green-50"
        >
          <WhatsAppIcon /> WhatsApp
        </a>
        <a
          href={`tel:${p.vendor_phone || ""}`}
          className="flex items-center justify-center gap-1 py-2 rounded text-[11px] font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright"
        >
          <PhoneIcon /> Call Now
        </a>
      </div>
    </div>
  );
}

export default function WholesalePage() {
  const [products, setProducts] = useState<WholesaleProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [bestPriceFor, setBestPriceFor] = useState<WholesaleProduct | null>(null);
  const offsetRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadFirst = () => {
    let alive = true;
    setLoading(true);
    setError(null);
    offsetRef.current = 0;
    getWholesaleProducts({ limit: PAGE_SIZE, offset: 0, search: search || undefined, category: category || undefined })
      .then((res) => {
        if (!alive) return;
        setProducts(res.products || []);
        setHasMore(res.has_more ?? (res.products?.length ?? 0) >= PAGE_SIZE);
        offsetRef.current = res.products?.length ?? 0;
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  };
  useEffect(() => {
    const c = loadFirst();
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category]);

  // Load category list for the filter chips (once).
  useEffect(() => {
    let alive = true;
    getCategories()
      .then((r) => alive && setCategories(r.categories || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const loadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    getWholesaleProducts({ limit: PAGE_SIZE, offset: offsetRef.current, search: search || undefined, category: category || undefined })
      .then((res) => {
        const more = res.products || [];
        setProducts((prev) => {
          const seen = new Set(prev.map((p) => p.name));
          return [...prev, ...more.filter((p) => !seen.has(p.name))];
        });
        offsetRef.current += more.length;
        setHasMore(res.has_more ?? more.length >= PAGE_SIZE);
      })
      .catch(() => setHasMore(false))
      .finally(() => setLoadingMore(false));
  };
  useEffect(() => {
    if (!hasMore || loading) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && loadMore(), { rootMargin: "600px" });
    obs.observe(el);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, loading]);

  const count = useMemo(() => products.length, [products]);

  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-lg font-bold text-gray-900">Wholesale Marketplace</h1>
        <div className="flex items-center gap-3">
          <Link href="/my-enquiries" className="text-xs font-semibold text-meesho-pink hover:underline">
            My Enquiries
          </Link>
          <span className="text-xs text-gray-500">{loading ? "Loading…" : `${count} products`}</span>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search wholesale products…"
          className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink"
        />
      </div>

      {/* Category filter chips (horizontal scroll, Meesho-style) */}
      {categories.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setCategory("")}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              category === "" ? "bg-meesho-pink text-white border-meesho-pink" : "bg-white text-gray-700 border-gray-200 hover:border-meesho-pink"
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setCategory(category === c.name ? "" : c.name)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                category === c.name ? "bg-meesho-pink text-white border-meesho-pink" : "bg-white text-gray-700 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {c.category_name}
            </button>
          ))}
        </div>
      )}

      {/* "Verified Sellers" style banner */}
      <div className="mb-4 bg-meesho-pink/10 border border-meesho-pink/20 rounded-lg px-3 py-2 text-xs text-gray-700 flex items-center gap-2">
        <span className="text-meesho-pink">✔</span> Verified sellers near you for wholesale &amp; bulk buying
      </div>

      {/* Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-100 rounded-lg p-3 h-44 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 text-gray-400">{error}</div>
      ) : products.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {products.map((p) => (
            <WholesaleCard key={p.name} p={p} onBestPrice={setBestPriceFor} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🏭</div>
          <p>No wholesale products yet. Set a wholesale price &amp; MOQ on a product to list it here.</p>
        </div>
      )}

      {/* Infinite scroll sentinel */}
      {!loading && !error && hasMore && (
        <div ref={sentinelRef} className="h-10 flex items-center justify-center mt-4">
          {loadingMore && <div className="w-5 h-5 border-2 border-gray-300 border-t-meesho-pink rounded-full animate-spin" />}
        </div>
      )}
      {!loading && !error && !hasMore && products.length > 0 && (
        <div className="text-center text-xs text-gray-400 mt-6">You&apos;ve reached the end 🎉</div>
      )}

      {/* IndiaMART-style "Get Best Price" requirement modal */}
      {bestPriceFor && <GetBestPriceModal product={bestPriceFor} onClose={() => setBestPriceFor(null)} />}
    </div>
  );
}
