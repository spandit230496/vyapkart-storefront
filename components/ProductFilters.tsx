"use client";

import { useState } from "react";

export interface FilterState {
  sort: "relevance" | "price_asc" | "price_desc" | "rating_desc";
  minPrice: number | null;
  maxPrice: number | null;
  minRating: number | null;
}

export const DEFAULT_FILTERS: FilterState = {
  sort: "relevance",
  minPrice: null,
  maxPrice: null,
  minRating: null,
};

const SORT_OPTIONS: { id: FilterState["sort"]; label: string }[] = [
  { id: "relevance", label: "Relevance" },
  { id: "price_asc", label: "Price: Low to High" },
  { id: "price_desc", label: "Price: High to Low" },
  { id: "rating_desc", label: "Rating: High to Low" },
];

const PRICE_RANGES: { label: string; min: number | null; max: number | null }[] = [
  { label: "All", min: null, max: null },
  { label: "Under ₹500", min: null, max:500 },
  { label: "₹500 – ₹1,000", min: 500, max: 1000 },
  { label: "₹1,000 – ₹2,000", min: 1000, max: 2000 },
  { label: "Above ₹2,000", min: 2000, max: null },
];

const RATINGS = [4.5, 4, 3.5, 3];

export default function ProductFilters({
  filters,
  onChange,
  resultCount,
  variant = "sidebar",
}: {
  filters: FilterState;
  onChange: (f: FilterState) => void;
  resultCount: number;
  variant?: "sidebar" | "bar";
}) {
  const [open, setOpen] = useState(false);

  const activeCount =
    (filters.sort !== "relevance" ? 1 : 0) +
    (filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0) +
    (filters.minRating !== null ? 1 : 0);

  const setSort = (sort: FilterState["sort"]) => onChange({ ...filters, sort });
  const setPrice = (min: number | null, max: number | null) => onChange({ ...filters, minPrice: min, maxPrice: max });
  const setRating = (minRating: number | null) => onChange({ ...filters, minRating });
  const clearAll = () => onChange({ ...DEFAULT_FILTERS });

  const filterBody = (
    <div className="space-y-5">
      <div>
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Sort by</h4>
        <div className="flex flex-wrap gap-2">
          {SORT_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setSort(o.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filters.sort === o.id
                  ? "bg-meesho-pink text-white border-meesho-pink"
                  : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Price</h4>
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setPrice(r.min, r.max)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                r.min === filters.minPrice && r.max === filters.maxPrice
                  ? "bg-meesho-pink text-white border-meesho-pink"
                  : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Rating</h4>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRating(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              filters.minRating === null
                ? "bg-meesho-pink text-white border-meesho-pink"
                : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
            }`}
          >
            Any
          </button>
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRating(r)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filters.minRating === r
                  ? "bg-meesho-pink text-white border-meesho-pink"
                  : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {r}★ & up
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // Meesho-style horizontal filter bar (homepage). Desktop: a row of chip groups
  // + "Filters" button that opens the bottom sheet. Mobile: just the Filters button.
  if (variant === "bar") {
    return (
      <>
        {/* Desktop: horizontal chip bar */}
        <div className="hidden md:flex items-center gap-2 flex-wrap">
          {/* Sort chips */}
          {SORT_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setSort(o.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filters.sort === o.id
                  ? "bg-meesho-pink text-white border-meesho-pink"
                  : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {o.label}
            </button>
          ))}
          <span className="w-px h-5 bg-gray-200 mx-1" />
          {/* Price chips */}
          {PRICE_RANGES.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setPrice(r.min, r.max)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                r.min === filters.minPrice && r.max === filters.maxPrice
                  ? "bg-meesho-pink text-white border-meesho-pink"
                  : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {r.label}
            </button>
          ))}
          <span className="w-px h-5 bg-gray-200 mx-1" />
          {/* Rating chips */}
          <button
            type="button"
            onClick={() => setRating(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              filters.minRating === null
                ? "bg-meesho-pink text-white border-meesho-pink"
                : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
            }`}
          >
            Any rating
          </button>
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRating(r)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filters.minRating === r
                  ? "bg-meesho-pink text-white border-meesho-pink"
                  : "bg-white text-gray-600 border-gray-200 hover:border-meesho-pink"
              }`}
            >
              {r}★ & up
            </button>
          ))}
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="ml-auto text-xs text-meesho-pink font-semibold underline"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Mobile: Filters button + bottom sheet */}
        <div className="md:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md border border-gray-200 bg-white text-sm font-semibold text-gray-700"
          >
            <span>⚙️</span> Filters
            {activeCount > 0 && (
              <span className="bg-meesho-pink text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                {activeCount}
              </span>
            )}
          </button>

          {open && (
            <div className="fixed inset-0 z-50">
              <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
              <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto">
                <div className="flex items-center justify-between p-4 border-b border-gray-100 sticky top-0 bg-white">
                  <h3 className="text-sm font-bold text-gray-900">Filters</h3>
                  <button type="button" onClick={() => setOpen(false)} className="text-gray-400 text-xl leading-none">
                    ×
                  </button>
                </div>
                <div className="p-4">{filterBody}</div>
                <div className="p-4 border-t border-gray-100 flex gap-3 sticky bottom-0 bg-white">
                  <button
                    type="button"
                    onClick={clearAll}
                    className="flex-1 py-2.5 rounded-md border border-gray-300 text-sm font-semibold text-gray-700"
                  >
                    Clear all
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex-1 py-2.5 rounded-md bg-meesho-pink text-white text-sm font-semibold"
                  >
                    Apply · {resultCount}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      {/* Desktop: inline sidebar */}
      <div className="hidden md:block bg-white border border-gray-100 rounded-xl p-4 sticky top-24">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-900">Filters</h3>
          {activeCount > 0 && (
            <button type="button" onClick={clearAll} className="text-xs text-meesho-pink font-semibold">
              Clear all
            </button>
          )}
        </div>
        {filterBody}
        <div className="mt-5 pt-4 border-t border-gray-100 text-xs text-gray-400">
          {resultCount} result{resultCount === 1 ? "" : "s"}
        </div>
      </div>

      {/* Mobile: filter button + bottom sheet */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md border border-gray-200 bg-white text-sm font-semibold text-gray-700"
        >
          <span>⚙️</span> Filters
          {activeCount > 0 && (
            <span className="bg-meesho-pink text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>

        {open && (
          <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 border-b border-gray-100 sticky top-0 bg-white">
                <h3 className="text-sm font-bold text-gray-900">Filters</h3>
                <button type="button" onClick={() => setOpen(false)} className="text-gray-400 text-xl leading-none">
                  ×
                </button>
              </div>
              <div className="p-4">{filterBody}</div>
              <div className="p-4 border-t border-gray-100 flex gap-3 sticky bottom-0 bg-white">
                <button
                  type="button"
                  onClick={clearAll}
                  className="flex-1 py-2.5 rounded-md border border-gray-300 text-sm font-semibold text-gray-700"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-2.5 rounded-md bg-meesho-pink text-white text-sm font-semibold"
                >
                  Apply · {resultCount}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
