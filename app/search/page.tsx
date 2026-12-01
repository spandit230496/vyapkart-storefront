"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProductGrid from "@/components/ProductGrid";

function SearchContent() {
  const sp = useSearchParams();
  const q = sp.get("q") || "";
  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      <h2 className="text-lg font-bold text-gray-900 mb-3">
        {q ? `Results for "${q}"` : "Search"}
      </h2>
      <ProductGrid search={q} showFilters />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>}>
      <SearchContent />
    </Suspense>
  );
}
