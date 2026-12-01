"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  getOrder,
  getMyRatings,
  rateProduct,
  resolveFileUrl,
  type OrderDetail,
  type MyRating,
} from "@/lib/api";
import { formatINR } from "@/lib/format";
import StarRating from "@/components/StarRating";

const STATUS_COLOR: Record<string, string> = {
  Pending: "bg-meesho-yellow text-gray-900",
  Processing: "bg-blue-100 text-blue-700",
  Packed: "bg-purple-100 text-purple-700",
  Shipped: "bg-teal-100 text-teal-700",
  Completed: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
};

export default function OrderDetailPage() {
  const params = useParams<{ name: string }>();
  const [data, setData] = useState<{ order: OrderDetail; items: any[]; vendor_orders: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [myRatings, setMyRatings] = useState<Record<string, MyRating>>({});
  const [saving, setSaving] = useState<string | null>(null);
  // Draft review state per product: { product: { rating, review } }
  const [drafts, setDrafts] = useState<Record<string, { rating: number; review: string }>>({});

  useEffect(() => {
    if (!params?.name) return;
    let alive = true;
    setLoading(true);
    getOrder(params.name)
      .then((d) => {
        if (!alive) return;
        setData(d);
        // Load the customer's existing ratings for these products.
        const prods = (d.items || []).map((it) => it.product).filter(Boolean);
        return getMyRatings(prods).then((r) => alive && setMyRatings(r.ratings || {}));
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [params?.name]);

  const handleRate = async (product: string, rating: number, orderName: string, review?: string) => {
    setSaving(product);
    try {
      const res = await rateProduct(product, rating, review, orderName);
      if (res.success) {
        setMyRatings((prev) => ({ ...prev, [product]: { rating, review: review || "" } }));
        // Clear the draft after a successful save.
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[product];
          return next;
        });
      }
    } catch (e: any) {
      alert(e?.message || "Could not save rating");
    } finally {
      setSaving(null);
    }
  };

  const setDraft = (product: string, patch: Partial<{ rating: number; review: string }>) => {
    setDrafts((prev) => {
      const existing = prev[product] || { rating: 0, review: "" };
      return { ...prev, [product]: { rating: patch.rating ?? existing.rating, review: patch.review ?? existing.review } };
    });
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-400">Loading order…</div>;
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <p className="text-gray-500 mb-4">{error || "Order not found."}</p>
        <Link href="/orders" className="text-meesho-pink font-semibold">← Back to orders</Link>
      </div>
    );
  }

  const { order, items, vendor_orders } = data;
  const date = order.creation ? new Date(order.creation).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  // Ratings are only allowed once the order is fulfilled.
  const canRate = order.status === "Completed";

  return (
    <div className="max-w-3xl mx-auto px-3 lg:px-6 py-4">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/orders" className="hover:text-meesho-pink">Orders</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">{order.name}</span>
      </nav>

      <div className="bg-white border border-gray-100 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{order.name}</h1>
            <div className="text-xs text-gray-500">{date} · {order.payment_method}</div>
          </div>
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLOR[order.status] || "bg-gray-100 text-gray-600"}`}>
            {order.status}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-gray-500">Payment:</span> <span className="font-medium">{order.payment_status}</span></div>
          <div><span className="text-gray-500">Total:</span> <span className="font-bold">{formatINR(order.grand_total)}</span></div>
        </div>
        {order.shipping_address?.[0] && (
          <div className="mt-3 text-sm text-gray-600 border-t border-gray-100 pt-3">
            <div className="font-semibold text-gray-800 mb-1">Deliver to</div>
            <div>{order.shipping_address[0].full_name}</div>
            <div>{order.shipping_address[0].address}, {order.shipping_address[0].city}, {order.shipping_address[0].state} - {order.shipping_address[0].pincode}</div>
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-lg p-4">
        <h2 className="font-bold text-gray-900 mb-3">Items</h2>
        <div className="space-y-4">
          {items.map((it, i) => {
            const myRating = myRatings[it.product];
            return (
              <div key={i} className="flex gap-3 border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                {/* Product image */}
                <Link href={`/product/${it.product}`} className="shrink-0">
                  {it.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveFileUrl(it.image)} alt={it.item_name} className="w-16 h-16 rounded-md object-cover bg-gray-50" />
                  ) : (
                    <div className="w-16 h-16 rounded-md bg-gray-100 flex items-center justify-center text-xl">🛍️</div>
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/product/${it.product}`} className="font-medium text-gray-800 text-sm hover:text-meesho-pink line-clamp-2">{it.item_name}</Link>
                      <div className="text-xs text-gray-500 mt-0.5">Qty {it.qty} × {formatINR(it.rate)}</div>
                      {it.vendor && (
                        <Link href={`/vendor/${it.vendor}`} className="text-[11px] text-meesho-pink mt-0.5 inline-block">
                          Sold by {it.vendor_name || it.vendor}
                        </Link>
                      )}
                    </div>
                    <span className="font-semibold text-sm shrink-0">{formatINR(it.amount)}</span>
                  </div>

                  {/* Rating control — only for completed orders */}
                  {canRate && (
                    <div className="mt-2">
                      {myRating ? (
                        <div className="flex items-center gap-1.5">
                          <StarRating value={myRating.rating} size={18} disabled />
                          <span className="text-xs font-medium text-gray-700">Your rating: {myRating.rating}/5</span>
                          <span className="text-[11px] text-meesho-green">✓</span>
                          {myRating.review && (
                            <span className="text-[11px] text-gray-400 line-clamp-1">"{myRating.review}"</span>
                          )}
                        </div>
                      ) : (
                        <div className="border border-gray-100 rounded-md p-2.5 bg-gray-50/60">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-gray-500">Rate this product:</span>
                            <StarRating
                              value={drafts[it.product]?.rating || 0}
                              size={20}
                              disabled={saving === it.product}
                              onChange={(v) => setDraft(it.product, { rating: v })}
                            />
                          </div>
                          <textarea
                            value={drafts[it.product]?.review || ""}
                            onChange={(e) => setDraft(it.product, { review: e.target.value })}
                            placeholder="Share your experience (optional)"
                            rows={2}
                            disabled={saving === it.product}
                            className="mt-2 w-full text-[12px] border border-gray-200 rounded-md px-2.5 py-1.5 outline-none focus:border-meesho-pink resize-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const rating = drafts[it.product]?.rating || 0;
                              if (rating < 1) {
                                alert("Please select a star rating first.");
                                return;
                              }
                              handleRate(it.product, rating, order.name, drafts[it.product]?.review || "");
                            }}
                            disabled={saving === it.product || (drafts[it.product]?.rating || 0) < 1}
                            className="mt-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold bg-meesho-pink text-white disabled:opacity-50"
                          >
                            {saving === it.product ? "Saving…" : "Save"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 pt-3 border-t border-dashed border-gray-200 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-gray-600">Delivery</span><span className="text-meesho-green">FREE</span></div>
          <div className="flex justify-between font-bold text-base pt-1"><span>Total</span><span>{formatINR(order.grand_total)}</span></div>
        </div>
      </div>

      {vendor_orders.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-lg p-4 mt-4">
          <h2 className="font-bold text-gray-900 mb-3">Vendor Fulfillment</h2>
          <div className="space-y-2">
            {vendor_orders.map((vo) => (
              <div key={vo.name} className="flex items-center justify-between text-sm border border-gray-100 rounded p-2">
                <div>
                  <div className="font-medium text-gray-800">{vo.name}</div>
                  <div className="text-xs text-gray-500">Vendor: {vo.vendor_name || vo.vendor}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLOR[vo.status] || "bg-gray-100 text-gray-600"}`}>
                  {vo.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
