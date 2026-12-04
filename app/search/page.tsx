"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProductGrid from "@/components/ProductGrid";

const SECTION_META: Record<string, { title: string; icon: string }> = {
  top: { title: "Top Products", icon: "⭐" },
  new: { title: "New Arrivals", icon: "🆕" },
  best: { title: "Best Sellers", icon: "🔥" },
};

function SearchContent() {
  const sp = useSearchParams();
  const q = sp.get("q") || "";
  const section = sp.get("section") || "";
  const secMeta = SECTION_META[section];
  const title = secMeta
    ? `${secMeta.icon} ${secMeta.title}`
    : q
      ? `Results for "${q}"`
      : "Search";

  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>
      {/* Curated sections keep their fixed ordering (no generic sort bar);
          plain search keeps the filters. */}
      <ProductGrid
        search={q}
        showFilters={!secMeta}
        section={secMeta ? (section as "top" | "new" | "best") : undefined}
      />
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
