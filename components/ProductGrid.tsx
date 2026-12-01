"use client";

import { useEffect, useMemo, useState } from "react";
import { getProducts, type Product } from "@/lib/api";
import { ratingFor } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import ProductFilters, { DEFAULT_FILTERS, type FilterState } from "@/components/ProductFilters";

export default function ProductGrid({
  category,
  search,
  title,
  showFilters = false,
  filterVariant = "sidebar",
  limit = 100,
}: {
  category?: string;
  search?: string;
  title?: string;
  showFilters?: boolean;
  filterVariant?: "sidebar" | "bar";
  limit?: number;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getProducts({
      category,
      search,
      limit,
      min_price: filters.minPrice ?? undefined,
      max_price: filters.maxPrice ?? undefined,
      sort: filters.sort === "relevance" ? undefined : filters.sort,
    })
      .then((res) => alive && setProducts(res.products || []))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, search, filters.minPrice, filters.maxPrice, filters.sort]);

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

  if (!showFilters) {
    return (
      <div>
        {title && <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>}
        {grid}
      </div>
    );
  }

  if (filterVariant === "bar") {
    return (
      <div>
        <ProductFilters filters={filters} onChange={setFilters} resultCount={visible.length} variant="bar" />
        <div className="mt-3">{grid}</div>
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
        <div className="flex-1 min-w-0">{grid}</div>
      </div>
    </div>
  );
}
