"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getWishlist, type WishlistItem } from "@/lib/api";
import { useWishlist } from "@/lib/wishlist-context";
import { resolveFileUrl } from "@/lib/api";

function formatINR(n: number) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

export default function WishlistPage() {
  const router = useRouter();
  const { toggle, refresh, loggedIn, ready } = useWishlist();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (!loggedIn) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    getWishlist()
      .then((res) => setItems(res.items || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // Wait until the provider has resolved login state to avoid a guest flash.
    if (!ready) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loggedIn]);

  const onToggle = async (product: string) => {
    try {
      await toggle(product);
      setItems((prev) => prev.filter((i) => i.product !== product));
    } catch {
      /* keep */
    }
  };

  if (!ready) {
    return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">❤️</div>
        <h1 className="text-lg font-bold text-gray-900 mb-2">Your wishlist</h1>
        <p className="text-sm text-gray-500 mb-6">Log in to save your favourite products here.</p>
        <Link
          href="/account?next=/wishlist"
          className="inline-block px-6 py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright"
        >
          Login / Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-gray-900">
          My Wishlist{" "}
          <span className="text-sm font-medium text-gray-400">({items.length} item{items.length === 1 ? "" : "s"})</span>
        </h1>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="text-sm text-meesho-pink font-semibold"
        >
          Continue shopping
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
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
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">❤️</div>
          <p className="font-semibold text-gray-600">Your wishlist is empty</p>
          <p className="text-sm mt-1 mb-4">Tap the heart on any product to save it here.</p>
          <Link href="/" className="inline-block px-6 py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((item) => {
            const img = resolveFileUrl(item.image ?? "");
            return (
              <div
                key={item.name}
                className="group bg-white rounded-lg overflow-hidden border border-gray-100 hover:shadow-lg transition-shadow fade-up"
              >
                <Link href={`/product/${item.product}`} className="block relative aspect-square bg-gray-100 overflow-hidden">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img}
                      alt={item.product_name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="9" cy="9" r="2" />
                        <path d="m21 15-3.5-3.5L6 23" />
                      </svg>
                    </div>
                  )}
                </Link>
                <div className="p-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-900">{formatINR(item.price)}</span>
                    {Number(item.mrp) > Number(item.price) && (
                      <span className="text-xs text-gray-400 line-through">{formatINR(item.mrp)}</span>
                    )}
                    {Number(item.mrp) > Number(item.price) && (
                      <span className="text-xs font-semibold text-meesho-pink">
                        {Math.round(((Number(item.mrp) - Number(item.price)) / Number(item.mrp)) * 100)}% off
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-gray-500 truncate">{item.product_name}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <Link
                      href={`/product/${item.product}`}
                      className="flex-1 text-center text-[11px] font-semibold text-meesho-pink border border-meesho-pink rounded px-2 py-1.5 hover:bg-meesho-pink-light"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => onToggle(item.product)}
                      aria-label="Remove from wishlist"
                      className="flex-1 text-[11px] font-semibold text-gray-600 border border-gray-300 rounded px-2 py-1.5 hover:bg-gray-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
