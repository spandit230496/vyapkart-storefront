"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getVendor, getProducts, getCurrentUser, getFollowedShopNames, toggleFollowShop, getVendorRatingSummary, getVendorReviews, resolveFileUrl, type Product, type ProductReview } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import { useStorefrontBrand } from "@/lib/storefront-brand";

export default function VendorStorePage() {
  const params = useParams<{ name: string }>();
  const router = useRouter();
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const [vendor, setVendor] = useState<{
    name: string;
    vendor_name: string;
    business_name?: string;
    profile_image?: string | null;
    rating?: number | null;
    rating_count?: number | null;
    product_count: number;
    categories: string[];
  } | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("");
  // Seller rating + reviews.
  const [ratingSummary, setRatingSummary] = useState<{ avg: number; count: number } | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsOpen, setReviewsOpen] = useState(false);
  // Follow-shop state.
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [confirmUnfollow, setConfirmUnfollow] = useState(false);

  // Load vendor info + all their products + follow state.
  useEffect(() => {
    if (!params?.name) return;
    let alive = true;
    setLoading(true);
    setError(null);
    getVendor(params.name)
      .then(async (res) => {
        if (!alive) return;
        setVendor(res.vendor);
        // Seller rating + reviews (public).
        try {
          const rsum = await getVendorRatingSummary(res.vendor.name);
          if (alive) setRatingSummary({ avg: rsum.avg, count: rsum.count });
        } catch {
          /* rating is optional */
        }
        try {
          const revs = await getVendorReviews(res.vendor.name, 5, 0);
          if (alive) setReviews(revs.reviews || []);
        } catch {
          /* reviews optional */
        }
        // Follow state (only if logged in).
        try {
          const user = await getCurrentUser();
          if (!alive) return;
          if (!user) {
            setLoggedIn(false);
            setFollowing(false);
          } else {
            setLoggedIn(true);
            const names = await getFollowedShopNames();
            if (alive) setFollowing((names.names || []).includes(res.vendor.name));
          }
        } catch {
          setLoggedIn(false);
          setFollowing(false);
        }
        return getProducts({ vendor: params.name, limit: 100 });
      })
      .then((res) => {
        if (!alive || !res) return;
        setProducts(res.products || []);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [params?.name]);

  const filtered = useMemo(
    () => (activeCategory ? products.filter((p) => p.category === activeCategory) : products),
    [products, activeCategory]
  );

  const onFollow = async () => {
    if (!loggedIn) {
      router.push(`/account?next=${encodeURIComponent(`/vendor/${params.name}`)}`);
      return;
    }
    if (following) {
      // Unfollow requires a confirm modal.
      setConfirmUnfollow(true);
      return;
    }
    setFollowBusy(true);
    try {
      const res = await toggleFollowShop(params.name);
      setFollowing(res.added);
    } catch (e: any) {
      alert(e?.message || "Could not follow shop");
    } finally {
      setFollowBusy(false);
    }
  };

  const confirmUnfollowAction = async () => {
    setConfirmUnfollow(false);
    setFollowBusy(true);
    try {
      const res = await toggleFollowShop(params.name);
      setFollowing(res.added);
    } catch (e: any) {
      alert(e?.message || "Could not unfollow shop");
    } finally {
      setFollowBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-3 py-6">
        <div className="h-8 w-1/3 bg-gray-100 rounded animate-pulse mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🏪</div>
        <h1 className="text-xl font-bold mb-2">Seller not found</h1>
        <p className="text-gray-500 text-sm mb-6">{error || "This seller is unavailable."}</p>
        <Link href="/" className="text-meesho-pink font-semibold">← Back to shop</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-24 md:pb-0">
      {/* Seller header */}
      <div className="px-3 md:px-5 py-4 bg-white border-b border-gray-100">
        <div className="flex items-center gap-3">
          {vendor.profile_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveFileUrl(vendor.profile_image)} alt={vendor.vendor_name} className="w-12 h-12 rounded-full object-cover shrink-0 bg-gray-100" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-meesho-pink text-white flex items-center justify-center text-lg font-bold shrink-0">
              {(vendor.vendor_name || "S").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold text-gray-900 truncate">{vendor.vendor_name}</h1>
            <p className="text-xs text-gray-500">
              {vendor.product_count} product{vendor.product_count === 1 ? "" : "s"} · {brandName} Seller
            </p>
            {(ratingSummary?.count || 0) > 0 ? (
              <button
                type="button"
                onClick={() => setReviewsOpen((o) => !o)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-gray-800 mt-0.5 hover:underline"
              >
                <StarRating value={ratingSummary!.avg} size={12} disabled />
                <span className="text-meesho-pink">{ratingSummary!.avg.toFixed(1)}</span>
                <span className="text-gray-400 font-normal">({ratingSummary!.count} rating{ratingSummary!.count === 1 ? "" : "s"})</span>
              </button>
            ) : (
              <p className="text-xs text-gray-400 mt-0.5">No ratings yet</p>
            )}
          </div>
          <div className="ml-auto flex flex-col items-end gap-1.5">
            <span className="text-[11px] font-semibold text-meesho-green bg-meesho-surface px-2 py-1 rounded">
              ✓ Verified Seller
            </span>
            {/* Follow shop button (Meesho-style) */}
            <button
              type="button"
              onClick={onFollow}
              disabled={followBusy}
              className={`text-[12px] font-semibold px-3 py-1.5 rounded border transition ${
                following
                  ? "border-gray-300 text-gray-700 bg-gray-50"
                  : "border-meesho-pink text-meesho-pink bg-white"
              }`}
            >
              {followBusy ? "…" : following ? "Following ✓" : "Follow Shop"}
            </button>
          </div>
        </div>
      </div>

      {/* Category filter chips */}
      {vendor.categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-3 md:px-5 py-3 bg-white border-b border-gray-100 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategory("")}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 ${
              activeCategory === "" ? "bg-meesho-pink text-white" : "bg-gray-100 text-gray-700"
            }`}
          >
            All
          </button>
          {vendor.categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 ${
                activeCategory === cat ? "bg-meesho-pink text-white" : "bg-gray-100 text-gray-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Seller reviews (collapsible) */}
      {reviewsOpen && (
        <div className="px-3 md:px-5 py-3 bg-white border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900 mb-2">Seller Reviews</h3>
          {reviews.length > 0 ? (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.name} className="border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-gray-800">{r.reviewer}</span>
                    <span className="text-[11px] text-gray-400">{r.date}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <StarRating value={r.rating} size={12} disabled />
                    <span className="text-[11px] text-gray-500">{r.rating}/5</span>
                  </div>
                  {r.review && <p className="text-[12px] text-gray-600 mt-1">{r.review}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-gray-400">No reviews yet. Buy from this seller and rate your experience.</p>
          )}
        </div>
      )}

      {/* Products */}
      <div className="px-3 md:px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          {activeCategory ? activeCategory : "All Products"} ({filtered.length})
        </h2>
        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.map((p) => (
              <ProductCard key={p.name} product={p} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400 text-sm">No products in this category yet.</div>
        )}
      </div>

      {/* Unfollow confirm modal */}
      {confirmUnfollow && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4" onClick={() => setConfirmUnfollow(false)}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl mb-2">🏪</div>
            <h3 className="font-bold text-gray-900 mb-1">Unfollow this shop?</h3>
            <p className="text-[13px] text-gray-500 mb-4">You will stop seeing updates from {vendor.vendor_name}.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmUnfollow(false)} className="flex-1 py-2.5 rounded-md border border-gray-200 text-gray-700 text-sm font-semibold">
                Cancel
              </button>
              <button type="button" onClick={confirmUnfollowAction} className="flex-1 py-2.5 rounded-md bg-meesho-red text-white text-sm font-semibold">
                Unfollow
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
