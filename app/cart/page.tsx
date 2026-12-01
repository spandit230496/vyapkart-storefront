"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { getProduct, resolveFileUrl } from "@/lib/api";
import { formatINR } from "@/lib/format";

export default function CartPage() {
  const { items, count, subtotal, mrpTotal, discount, setQty, removeItem, patchProduct, isReady } = useCart();
  const router = useRouter();

  // Backfill missing product images: items added from the product detail page
  // before `get_product` returned a top-level `image` have no image snapshot.
  // Fetch the fresh product and merge its image into the cart item.
  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    (async () => {
      for (const item of items) {
        if (item.product.image) continue;
        try {
          const fresh = await getProduct(item.product.name);
          if (cancelled) return;
          if (fresh && fresh.image) patchProduct({ ...item.product, image: fresh.image });
        } catch {
          /* product unavailable — leave the placeholder */
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, items.length]);

  if (!isReady) {
    return <div className="max-w-6xl mx-auto px-4 py-20 text-center text-gray-400">Loading cart…</div>;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-gray-500 text-sm mb-6">Looks like you haven&apos;t added anything yet.</p>
        <Link href="/" className="inline-block bg-meesho-pink text-white px-8 py-3 rounded-md font-semibold hover:bg-meesho-pink-bright">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">My Cart ({count} items)</h1>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => {
            const img = resolveFileUrl(item.product.image);
            const price = Number(item.prefs?.price ?? item.product.price) || 0;
            const mrp = Number(item.prefs?.mrp ?? item.product.mrp) || 0;
            return (
              <div key={item.product.name} className="bg-white border border-gray-100 rounded-lg p-3 flex gap-3">
                <Link href={`/product/${item.product.name}`} className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt={item.product.product_name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-2xl">🛍️</div>
                  )}
                </Link>
                <div className="flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/product/${item.product.name}`} className="text-sm font-semibold text-gray-800 hover:text-meesho-pink line-clamp-2">
                        {item.product.product_name}
                      </Link>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Sold by <span className="text-gray-700 font-medium">{item.product.vendor_name || item.product.vendor}</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">In stock: {item.product.stock_qty}</div>
                      {item.prefs?.size || item.prefs?.variant ? (
                        <div className="text-[11px] text-gray-600 mt-1 flex items-center gap-1.5 flex-wrap">
                          {item.prefs?.size && <span className="bg-gray-100 rounded px-1.5 py-0.5">Size: {item.prefs.size}</span>}
                          {item.prefs?.variant && <span className="bg-gray-100 rounded px-1.5 py-0.5">Variant: {item.prefs.variant}</span>}
                          {item.prefs?.easyReturns && (
                            <span className={`rounded px-1.5 py-0.5 ${item.prefs.easyReturns === "yes" ? "bg-green-50 text-meesho-green" : "bg-orange-50 text-orange-600"}`}>
                              {item.prefs.easyReturns === "yes" ? "Easy Returns" : "No Easy Returns"}
                            </span>
                          )}
                        </div>
                      ) : null}
                    </div>
                    <button onClick={() => removeItem(item.product.name)} className="text-gray-400 hover:text-meesho-red text-sm" aria-label="Remove">
                      ✕
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-lg font-bold text-gray-900">{formatINR(price * item.qty)}</span>
                    {mrp > price && <span className="text-xs text-gray-400 line-through">{formatINR(mrp * item.qty)}</span>}
                  </div>
                  <div className="mt-auto flex items-center gap-2">
                    <div className="flex items-center border border-gray-200 rounded overflow-hidden">
                      <button onClick={() => setQty(item.product.name, item.qty - 1)} className="px-2.5 py-1 text-gray-600 hover:bg-gray-50">−</button>
                      <span className="px-3 py-1 text-sm font-medium border-x border-gray-200">{item.qty}</span>
                      <button onClick={() => setQty(item.product.name, item.qty + 1)} className="px-2.5 py-1 text-gray-600 hover:bg-gray-50">+</button>
                    </div>
                    <button onClick={() => removeItem(item.product.name)} className="text-xs text-meesho-pink font-medium">
                      REMOVE
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Price summary */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-100 rounded-lg p-4 sticky top-20">
            <h2 className="font-bold text-gray-900 mb-3">Price Details</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Price ({count} items)</span>
                <span>{formatINR(mrpTotal)}</span>
              </div>
              <div className="flex justify-between text-meesho-green">
                <span>Discount</span>
                <span>− {formatINR(discount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Delivery</span>
                <span className="text-meesho-green font-medium">FREE</span>
              </div>
              <div className="border-t border-dashed border-gray-200 my-2" />
              <div className="flex justify-between font-bold text-base">
                <span>Total Amount</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="text-xs text-meesho-green">You will save {formatINR(discount)} on this order</div>
            </div>
            <button
              onClick={() => router.push("/checkout")}
              className="w-full mt-4 py-3 rounded-md font-bold text-white bg-meesho-pink hover:bg-meesho-pink-bright transition-colors"
            >
              Place Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
