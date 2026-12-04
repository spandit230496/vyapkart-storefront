"use client";

import Link from "next/link";
import type { Product } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

/**
 * A themed home-page product section (Top Products / New Arrivals / Best
 * Sellers). Uses the SAME ProductCard as the main grid so every section shares
 * one consistent theme. Renders nothing when there are no products.
 *
 * Mobile: horizontal snap scroll. Desktop (md+): responsive grid.
 */
export default function HomeSection({
  title,
  icon,
  products,
  href,
}: {
  title: string;
  icon?: string;
  products: Product[];
  href?: string;
}) {
  if (!products || products.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          {icon && <span className="text-xl">{icon}</span>}
          {title}
        </h2>
        {href && (
          <Link href={href} className="text-xs font-semibold text-meesho-pink shrink-0">
            View all →
          </Link>
        )}
      </div>
      {/* Mobile: swipeable row. Desktop: grid (same cards, same theme). */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {products.map((p) => (
          <ProductCard key={`${title}-${p.name}`} product={p} />
        ))}
      </div>
    </section>
  );
}
