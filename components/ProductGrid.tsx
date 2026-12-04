"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getProducts, type Product } from "@/lib/api";
import { ratingFor } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import ProductFilters, { DEFAULT_FILTERS, type FilterState } from "@/components/ProductFilters";

const PAGE_SIZE = 40;

export default function ProductGrid({
  category,
  search,
  title,
  showFilters = false,
  filterVariant = "sidebar",
  limit = 100,
  section,
}: {
  category?: string;
  search?: string;
  title?: string;
  showFilters?: boolean;
  filterVariant?: "sidebar" | "bar";
  limit?: number;
  section?: "top" | "new" | "best";
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const offsetRef = useRef(0);
  const pageSize = useMemo(() => Math.min(limit, PAGE_SIZE), [limit]);

  // Reset + load the first page whenever a filter/search/category changes.
  const loadFirstPage = useCallback(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    offsetRef.current = 0;
    getProducts({
      category,
      search,
      limit: pageSize,
      offset: 0,
      min_price: filters.minPrice ?? undefined,
      max_price: filters.maxPrice ?? undefined,
      sort: filters.sort === "relevance" ? undefined : filters.sort,
      section,
    })
      .then((res) => {
        if (!alive) return;
        setProducts(res.products || []);
        setHasMore(res.has_more ?? (res.products?.length ?? 0) >= pageSize);
        offsetRef.current = res.products?.length ?? 0;
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, search, filters.minPrice, filters.maxPrice, filters.sort, pageSize, section]);

  useEffect(() => {
    const cleanup = loadFirstPage();
    return cleanup;
  }, [loadFirstPage]);

  // Infinite scroll: append the next page when the sentinel enters the viewport.
  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    getProducts({
      category,
      search,
      limit: pageSize,
      offset: offsetRef.current,
      min_price: filters.minPrice ?? undefined,
      max_price: filters.maxPrice ?? undefined,
      sort: filters.sort === "relevance" ? undefined : filters.sort,
      section,
    })
      .then((res) => {
        const more = res.products || [];
        setProducts((prev) => {
          const seen = new Set(prev.map((p) => p.name));
          return [...prev, ...more.filter((p) => !seen.has(p.name))];
        });
        offsetRef.current += more.length;
        setHasMore(res.has_more ?? more.length >= pageSize);
      })
      .catch(() => setHasMore(false))
      .finally(() => setLoadingMore(false));
  }, [loading, loadingMore, hasMore, category, search, filters.minPrice, filters.maxPrice, filters.sort, pageSize, section]);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!hasMore || loading) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: "600px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading, loadMore]);

  // Rating filter is client-side (rating is deterministic, not a DB field).
  const visible = useMemo(() => {
    if (filters.minRating === null) return products;
    return products.filter((p) => parseFloat(ratingFor(p.product_name)) >= (filters.minRating ?? 0));
  }, [products, filters.minRating]);

  const grid = loading ? (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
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
  ) : error ? (
    <div className="text-center py-16 text-gray-400">
      <p>{error}</p>
    </div>
  ) : visible.length ? (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
      {visible.map((p) => (
        <ProductCard key={p.name} product={p} />
      ))}
    </div>
  ) : (
    <div className="text-center py-16 text-gray-400">
      <div className="text-4xl mb-3">📦</div>
      <p>No products found.</p>
      {filters.minPrice !== null || filters.maxPrice !== null || filters.minRating !== null || filters.sort !== "relevance" ? (
        <button
          type="button"
          onClick={() => setFilters(DEFAULT_FILTERS)}
          className="mt-3 text-sm text-meesho-pink font-semibold"
        >
          Clear filters
        </button>
      ) : null}
    </div>
  );

  const body = (
    <div>
      {title && <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>}
      {grid}
      {/* Infinite-scroll sentinel + loading indicator */}
      {!loading && !error && hasMore && (
        <div ref={sentinelRef} className="h-10 flex items-center justify-center mt-4">
          {loadingMore && (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span className="w-4 h-4 border-2 border-gray-300 border-t-meesho-pink rounded-full animate-spin" />
              Loading more…
            </div>
          )}
        </div>
      )}
      {!loading && !error && !hasMore && products.length > 0 && (
        <div className="text-center text-xs text-gray-400 mt-6">You&apos;ve reached the end 🎉</div>
      )}
    </div>
  );

  if (!showFilters) {
    return body;
  }

  if (filterVariant === "bar") {
    return (
      <div>
        <ProductFilters filters={filters} onChange={setFilters} resultCount={visible.length} variant="bar" />
        <div className="mt-3">{body}</div>
      </div>
    );
  }

  return (
    <div>
      {title && <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>}
      <div className="flex flex-col md:flex-row gap-5">
        {/* ProductFilters renders the desktop sidebar (md+) and mobile button (below md) as siblings */}
        <div className="md:w-60 md:shrink-0">
          <ProductFilters filters={filters} onChange={setFilters} resultCount={visible.length} />
        </div>
        <div className="flex-1 min-w-0">{body}</div>
      </div>
    </div>
  );
}
