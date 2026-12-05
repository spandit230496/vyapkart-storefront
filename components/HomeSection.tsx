"use client";

import Link from "next/link";
import type { Product } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

/**
 * A themed home-page product section (Top Products / New Arrivals / Best
 * Sellers). Uses the SAME ProductCard as the main grid so every section shares
 * one consistent theme. Renders nothing when there are no products.
 *
 * Horizontally scrollable on ALL screens (swipeable row). "View more" links
 * to a dedicated section listing page (/search?section=<id>) showing all
 * products of that section with the same curated ordering.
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
            View more →
          </Link>
        )}
      </div>
      {/* Horizontal scrollable row — swipe on ALL screens. Cards use a FIXED
          width (not a percentage) so they stay a readable, consistent size on
          every device — a percentage like w-[46%] makes the cards cramped on
          wide phones/tablets (4-5 crammed in a row) and the row overflows
          awkwardly. Fixed px = ~2.3 cards on mobile, more on desktop, always
          legible. */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1 -mx-3 px-3">
        {products.map((p) => (
          <div key={`${title}-${p.name}`} className="snap-start shrink-0 w-[168px] sm:w-[190px] md:w-[210px]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
