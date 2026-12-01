"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyRatings, getProducts, resolveFileUrl, type Product } from "@/lib/api";

export default function SharedProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [ratings, setRatings] = useState<Record<string, { rating: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getProducts({ limit: 100 }), getMyRatings().catch(() => ({ ratings: {} }))])
      .then(([pr, rr]) => {
        setProducts(pr.products || []);
        setRatings((rr as any).ratings || {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // "Shared products" = products you've rated (a proxy for engagement). Show all catalog products
  // you've interacted with; for the MVP, show the products you've rated.
  const shared = products.filter((p) => ratings[p.name]);

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/account" className="hover:text-meesho-pink">Account</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">Shared Products</span>
      </nav>
      <h1 className="text-lg font-bold text-gray-900 mb-4">Shared Products</h1>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading…</div>
      ) : shared.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {shared.map((p) => (
            <Link key={p.name} href={`/product/${p.name}`} className="bg-white border border-gray-100 rounded-lg overflow-hidden">
              {p.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveFileUrl(p.image)} alt={p.product_name} className="aspect-square object-cover w-full" />
              ) : (
                <div className="aspect-square bg-gray-100 flex items-center justify-center text-3xl">🛍️</div>
              )}
              <div className="p-2">
                <div className="text-[11px] text-gray-600 line-clamp-2">{p.product_name}</div>
                <div className="text-[11px] text-gray-400 mt-0.5">You rated {ratings[p.name]?.rating}★</div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🔄</div>
          <p className="text-sm">No shared products yet. Rate products you&apos;ve ordered and they&apos;ll appear here.</p>
        </div>
      )}
    </div>
  );
}
