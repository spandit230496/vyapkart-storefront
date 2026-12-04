"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/api";
import { resolveFileUrl } from "@/lib/api";
import { useWishlist } from "@/lib/wishlist-context";

function formatINR(n: number) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

/** Deterministic pseudo-rating 3.6-4.6 from the product name (Meesho cards show ratings). */
function ratingFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return (3.6 + (h % 11) / 10).toFixed(1);
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={filled ? "#7d58ba" : "none"}
      stroke={filled ? "#7d58ba" : "#414154"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { isWishlisted, toggle, loggedIn, ready } = useWishlist();
  const price = Number(product.price) || 0;
  const mrp = Number(product.mrp) || 0;
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const img = resolveFileUrl(product.image);
  const rating = ratingFor(product.product_name);
  const wished = isWishlisted(product.name);

  const onHeart = async (e: React.MouseEvent) => {
    // Don't navigate to the product page when toggling the heart.
    e.preventDefault();
    e.stopPropagation();
    if (!loggedIn) {
      router.push(`/account?next=${encodeURIComponent(`/product/${product.name}`)}`);
      return;
    }
    try {
      await toggle(product.name);
    } catch {
      // Network/permission error — keep current state.
    }
  };

  return (
    <Link
      href={`/product/${product.name}`}
      className="group bg-white rounded-lg overflow-hidden border border-gray-100 hover:shadow-lg transition-shadow fade-up"
    >
      <div className="relative aspect-square bg-gray-100 overflow-hidden">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={product.product_name}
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
        {/* Promoted / Sponsored badge — surfaced from a paid promotion bid */}
        {product.promoted && (
          <span className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded shadow-sm">
            <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.4 6.5L21 11l-6.6 2.5L12 20l-2.4-6.5L3 11l6.6-2.5L12 2z" />
            </svg>
            Sponsored
          </span>
        )}
        {/* Meesho-style wishlist heart — top-right of the tile */}
        <button
          type="button"
          onClick={onHeart}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center bg-white shadow-sm hover:scale-110 transition-transform ${
            wished ? "opacity-100" : "opacity-90"
          }`}
        >
          <HeartIcon filled={wished} />
        </button>
      </div>
      <div className="p-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-gray-900">{formatINR(price)}</span>
          <span className="text-xs text-gray-400 line-through">{mrp > price ? formatINR(mrp) : ""}</span>
          {discount > 0 && <span className="text-xs font-semibold text-meesho-pink">{discount}% off</span>}
        </div>
        <div className="mt-1 flex items-center gap-1">
          <span className="meesho-rating">
            {rating} <span className="text-[9px]">★</span>
          </span>
          <span className="text-[11px] text-gray-500 truncate">{product.product_name}</span>
        </div>
        <div className="mt-1 text-[11px] font-medium text-meesho-green">Free Delivery</div>
      </div>
    </Link>
  );
}
