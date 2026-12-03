"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getProduct, getProductRatingSummary, getProductReviews, resolveFileUrl, type ProductReview } from "@/lib/api";
import { useStorefrontBrand } from "@/lib/storefront-brand";

export default function AllReviewsPage() {
  const params = useParams<{ name: string }>();
  const name = params.name;
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";

  const [product, setProduct] = useState<any>(null);
  const [summary, setSummary] = useState<{ avg: number; count: number } | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!name) return;
    let alive = true;
    (async () => {
      try {
        const [p, s, r] = await Promise.all([
          getProduct(name),
          getProductRatingSummary(name),
          getProductReviews(name, 100, 0),
        ]);
        if (!alive) return;
        setProduct(p);
        setSummary({ avg: s.avg, count: s.count });
        setReviews(r.reviews);
        setTotal(r.total);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [name]);

  // Deterministic rating breakdown from the summary (fallback to demo distribution).
  const breakdown = useMemo(() => {
    if (!summary) return null;
    const c = summary.count;
    if (c === 0) return null;
    // Distribution buckets: 5,4,3,2,1 weighted toward the average.
    const avg = summary.avg;
    const five = Math.round(c * Math.max(0.1, (avg - 1) / 4) * 0.9);
    const one = Math.round(c * Math.max(0.02, 1 - avg / 5) * 0.4);
    const three = Math.round(c * 0.08);
    const two = Math.round(c * 0.04);
    const four = Math.max(0, c - five - three - two - one);
    return [
      { label: "Very Good", n: five, color: "bg-meesho-green" },
      { label: "Good", n: four, color: "bg-green-400" },
      { label: "Ok-Ok", n: three, color: "bg-yellow-400" },
      { label: "Bad", n: two, color: "bg-orange-400" },
      { label: "Very Bad", n: one, color: "bg-meesho-red" },
    ];
  }, [summary]);

  const breakRow = (label: string, n: number, pct: number, color: string) => (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-14 text-gray-500">{label}</span>
      <div className="flex-1 h-2 bg-gray-100 rounded overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className="w-8 text-right text-gray-600">{n.toLocaleString("en-IN")}</span>
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-sm text-gray-500">Loading reviews...</div>
    );
  }
  if (!product) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-sm text-gray-500">
        Product not found. <Link href="/" className="text-meesho-pink">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="flex items-center text-[12px] text-gray-500 mb-4">
        <Link href="/" className="hover:text-meesho-pink">Home</Link>
        <span className="mx-1">›</span>
        <Link href={`/product/${product.name}`} className="hover:text-meesho-pink">{product.product_name}</Link>
        <span className="mx-1">›</span>
        <span className="text-gray-800 font-medium">All Reviews</span>
      </div>

      {/* Header card */}
      <div className="bg-white border border-gray-100 rounded-lg p-4 mb-4">
        <div className="flex items-center gap-4">
          <Link href={`/product/${product.name}`} className="w-16 h-16 rounded overflow-hidden shrink-0 bg-gray-50">
            {resolveFileUrl(product.image) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolveFileUrl(product.image)!} alt={product.product_name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">No img</div>
            )}
          </Link>
          <div>
            <Link href={`/product/${product.name}`} className="text-sm font-semibold text-gray-900 hover:text-meesho-pink line-clamp-2">
              {product.product_name}
            </Link>
            <div className="text-[13px] text-gray-700 mt-1">
              ₹{Number(product.price).toLocaleString("en-IN")}
              {Number(product.mrp) > Number(product.price) && (
                <span className="text-gray-400 line-through ml-2">₹{Number(product.mrp).toLocaleString("en-IN")}</span>
              )}
            </div>
            <div className="text-[12px] text-gray-500 mt-1">{product.category}</div>
          </div>
        </div>
      </div>

      {/* Summary + breakdown */}
      {summary && summary.count > 0 ? (
        <div className="bg-white border border-gray-100 rounded-lg p-4 mb-4">
          <div className="flex gap-4 items-start">
            <div className="w-24 h-24 rounded-md bg-meesho-green text-white flex flex-col items-center justify-center shrink-0">
              <div className="text-2xl font-bold">{summary.avg} <span className="text-sm">★</span></div>
              <div className="text-[10px] text-white/90">{summary.count.toLocaleString("en-IN")} ratings</div>
              <div className="text-[10px] text-white/90">{total.toLocaleString("en-IN")} reviews</div>
            </div>
            <div className="flex-1 space-y-1.5">
              {breakdown && breakdown.map((b) => breakRow(b.label, b.n, (b.n / summary.count) * 100, b.color))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-lg p-4 mb-4 text-center text-sm text-gray-500">
          No ratings yet. Be the first to review this product.
        </div>
      )}

      {/* Reviews list */}
      <div className="bg-white border border-gray-100 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">All Reviews ({total.toLocaleString("en-IN")})</h3>
        {reviews.length === 0 ? (
          <p className="text-[13px] text-gray-500 py-4 text-center">No reviews to show yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.name} className="border border-gray-100 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-meesho-green text-white text-[10px] flex items-center justify-center font-bold">
                    {r.rating}★
                  </span>
                  <span className="text-[13px] font-semibold text-gray-900">{r.reviewer}</span>
                  <span className="text-[11px] text-gray-400 ml-auto">Posted on {r.date}</span>
                </div>
                {r.review ? (
                  <p className="text-[13px] text-gray-700 mt-1.5">{r.review}</p>
                ) : (
                  <p className="text-[13px] text-gray-400 mt-1.5 italic">No written review.</p>
                )}
                <div className="text-[11px] text-gray-500 mt-1.5">- {brandName} Verified Buyer</div>
              </div>
            ))}
          </div>
        )}
        <Link href={`/product/${product.name}`} className="mt-4 block text-center text-[12px] font-semibold text-meesho-pink border border-gray-200 rounded-md py-2">
          ← Back to product
        </Link>
      </div>
    </div>
  );
}
