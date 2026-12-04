"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getProduct, getProducts, getDefaultAddress, getProductRatingSummary, resolveFileUrl, type ProductDetail, type Product, type Address } from "@/lib/api";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import { formatINR, ratingFor } from "@/lib/format";
import RichText from "@/components/RichText";

/** Deterministic pseudo review count (Meesho shows real counts; ours derives a stable one). */
function reviewsFor(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return 800 + (h % 2800);
}

/** Deterministic rating distribution (sums to total, mimics Meesho's skew toward high). */
function ratingBreakdown(name: string) {
  const total = reviewsFor(name);
  const r = ratingFor(name);
  const veryGood = Math.round(total * 0.52);
  const good = Math.round(total * 0.24);
  const ok = Math.round(total * 0.12);
  const bad = Math.round(total * 0.04);
  const veryBad = total - veryGood - good - ok - bad;
  return { total, rating: r, veryGood, good, ok, bad, veryBad };
}

function CartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="19" cy="21" r="1.5" />
      <path d="M2.5 3h2l2.4 12.4a2 2 0 0 0 2 1.6h9.6a2 2 0 0 0 2-1.6L22 7H6" />
    </svg>
  );
}

function HeartIcon({ filled = false, size = 16 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "#7d58ba" : "none"} stroke={filled ? "#7d58ba" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

export default function ProductPage() {
  const params = useParams<{ name: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const { isWishlisted, toggle, loggedIn, ready } = useWishlist();
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);
  const [related, setRelated] = useState<Product[]>([]);
  const [address, setAddress] = useState<Address | null>(null);
  const [realRating, setRealRating] = useState<{ avg: number; count: number } | null>(null);
  // Meesho "SELECT PREFERENCES" bottom sheet (size + easy returns).
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefSize, setPrefSize] = useState("Free Size");
  const [prefReturns, setPrefReturns] = useState<"yes" | "no">("yes");
  const [prefBuyNow, setPrefBuyNow] = useState(false);

  // Derive Meesho-style size options from the product category (same-to-same copy).
  const sizeOptions = useMemo(() => {
    const cat = (product?.category || "").toLowerCase();
    if (cat.includes("fashion") || cat.includes("apparel") || cat.includes("clothing") || cat.includes("ethnic")) {
      return ["S", "M", "L", "XL", "XXL"];
    }
    if (cat.includes("footwear") || cat.includes("shoe") || cat.includes("sandal")) {
      return ["6", "7", "8", "9", "10", "11"];
    }
    if (cat.includes("baby") || cat.includes("kids") || cat.includes("toddler")) {
      return ["0-6M", "6-12M", "1-2Y", "2-4Y", "4-6Y"];
    }
    return ["Free Size"];
  }, [product]);

  // Meesho-style variant (color) options — derived deterministically from the product.
  const VARIANT_PALETTE: { name: string; hex: string }[] = [
    { name: "Black", hex: "#1E1E1E" },
    { name: "White", hex: "#F5F5F5" },
    { name: "Navy", hex: "#1A3B7C" },
    { name: "Maroon", hex: "#7B1E1E" },
    { name: "Green", hex: "#026127" },
    { name: "Beige", hex: "#DBD1B9" },
    { name: "Purple", hex: "#7D58BA" },
    { name: "Teal", hex: "#5AABC2" },
  ];
  const variantOptions = useMemo(() => {
    const name = product?.name || product?.product_name || "";
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    // Pick 3 distinct colors from the palette.
    const out: { name: string; hex: string }[] = [];
    for (let i = 0; i < 3; i++) {
      out.push(VARIANT_PALETTE[(h + i * 2) % VARIANT_PALETTE.length]);
    }
    return out;
  }, [product]);
  const [prefVariant, setPrefVariant] = useState("");

  useEffect(() => {
    if (!params?.name) return;
    let alive = true;
    setLoading(true);
    setRelated([]);
    setRealRating(null);
    getProduct(params.name)
      .then((p) => {
        if (!alive) return;
        setProduct(p);
        // Real customer ratings (aggregate) — shown when present, else demo.
        getProductRatingSummary(p.name)
          .then((r) => alive && setRealRating(r))
          .catch(() => {});
        // Related products: same category (exclude self), for "You might also like".
        if (p.category) {
          getProducts({ category: p.category, limit: 12 })
            .then((res) => alive && setRelated((res.products || []).filter((x) => x.name !== p.name).slice(0, 8)))
            .catch(() => {});
        }
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [params?.name]);

  // Delivery location bar: prefer the default address's city - pincode.
  useEffect(() => {
    getDefaultAddress()
      .then((res) => {
        const a = res.address;
        if (a) setAddress(a);
      })
      .catch(() => {});
  }, []);

  const reviews = useMemo(() => {
    const base = product ? ratingBreakdown(product.product_name) : null;
    if (!base) return null;
    // When real customer ratings exist, show the real aggregate (with a real count).
    if (realRating && realRating.count > 0) {
      return { ...base, rating: realRating.avg, total: realRating.count };
    }
    return base;
  }, [product, realRating]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-3 py-4">
        <div className="aspect-square bg-gray-100 rounded-xl animate-pulse" />
        <div className="mt-4 space-y-3">
          <div className="h-6 w-2/3 bg-gray-100 rounded animate-pulse" />
          <div className="h-8 w-1/3 bg-gray-100 rounded animate-pulse" />
          <div className="h-12 w-full bg-gray-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <h1 className="text-xl font-bold mb-2">Product not found</h1>
        <p className="text-gray-500 text-sm mb-6">{error || "This product is unavailable."}</p>
        <Link href="/" className="text-meesho-pink font-semibold">← Back to shop</Link>
      </div>
    );
  }

  const price = Number(product.price) || 0;
  const mrp = Number(product.mrp) || 0;
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const images = product.images?.length ? product.images : [{ image: product.image, is_primary: 1 }];
  const rating = realRating && realRating.count > 0 ? realRating.avg : ratingFor(product.product_name);
  const wished = isWishlisted(product.name);
  const deliveryText = address ? `${address.city} - ${address.pincode}` : "Add delivery location";

  const handleAdd = (buyNow = false) => {
    // Products with size / easy-return preferences show the Meesho "SELECT PREFERENCES" sheet first.
    const hasPrefs = true; // all demo products offer size + variant + easy returns toggle
    if (hasPrefs) {
      setPrefBuyNow(buyNow);
      // Default the size + variant selection to the first derived options.
      setPrefSize(sizeOptions[0] || "Free Size");
      setPrefVariant(variantOptions[0]?.name || "");
      setPrefsOpen(true);
      return;
    }
    addItem(product as any, 1);
    setAdded(true);
    if (buyNow) {
      if (!loggedIn) {
        router.push(`/account?next=${encodeURIComponent("/cart")}`);
      } else {
        router.push("/cart");
      }
      return;
    }
    setTimeout(() => setAdded(false), 1200);
  };

  // Apply the chosen preference and add to cart (from the SELECT PREFERENCES sheet).
  const confirmPrefs = () => {
    const basePrice = Number(product.price) || 0;
    const baseMrp = Number(product.mrp) || 0;
    // NO (restricted returns) is the discounted price; YES (full returns) is base.
    const noPrice = Math.max(1, Math.round(basePrice * 0.88));
    const chosenPrice = prefReturns === "no" ? noPrice : basePrice;
    const chosenMrp = prefReturns === "no" ? Math.max(chosenPrice, Math.round(baseMrp * 0.88)) : baseMrp;
    addItem(
      product as any,
      1,
      { size: prefSize, variant: prefVariant, easyReturns: prefReturns, price: chosenPrice, mrp: chosenMrp }
    );
    setAdded(true);
    setPrefsOpen(false);
    if (prefBuyNow) {
      if (!loggedIn) {
        router.push(`/account?next=${encodeURIComponent("/cart")}`);
      } else {
        router.push("/cart");
      }
      return;
    }
    setTimeout(() => setAdded(false), 1200);
  };

  const onHeart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!loggedIn) {
      router.push(`/account?next=${encodeURIComponent(`/product/${product.name}`)}`);
      return;
    }
    try {
      await toggle(product.name);
    } catch {
      /* keep */
    }
  };

  const breakRow = (label: string, value: string, pct: number, color: string) => (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-16 text-gray-600 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(4, pct)}%` }} />
      </div>
      <span className="w-10 text-right text-gray-500 shrink-0">{value}</span>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto pb-24 md:pb-0">
      {/* Delivery location bar — uses the homepage's default address; changeable from here */}
      <Link href={loggedIn ? "/addresses" : "/account?next=/addresses"} className="flex items-center gap-2 px-3 py-2 bg-white border-b border-gray-100 text-[13px]">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1a73e8" strokeWidth="2">
          <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <span className="text-gray-800">Delivering to <span className="font-semibold">{deliveryText}</span></span>
        <span className="text-gray-400 ml-auto">Change ›</span>
      </Link>

      {/* Main image carousel */}
      <div className="relative aspect-square bg-white">
        {resolveFileUrl(images[activeImage]?.image) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolveFileUrl(images[activeImage]?.image)}
            alt={product.product_name}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-6xl">🛍️</div>
        )}
        {/* Carousel dots */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <span key={i} className={`w-1.5 h-1.5 rounded-full ${i === activeImage ? "bg-meesho-pink" : "bg-gray-300"}`} />
            ))}
          </div>
        )}
        {/* Image thumbnails */}
        {images.length > 1 && (
          <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-2 px-3">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(i)}
                className={`w-12 h-12 rounded-md border-2 overflow-hidden shrink-0 ${i === activeImage ? "border-meesho-pink" : "border-transparent"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolveFileUrl(img.image)} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-3 md:px-5">
        {/* Title + wishlist/share */}
        <div className="flex items-start justify-between gap-2 pt-3">
          <h1 className="text-[15px] leading-snug text-gray-900 flex-1">
            {product.product_name}
            {product.promoted && (
              <span className="ml-2 inline-flex items-center gap-1 align-middle bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded shadow-sm">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l2.4 6.5L21 11l-6.6 2.5L12 20l-2.4-6.5L3 11l6.6-2.5L12 2z" />
                </svg>
                Sponsored
              </span>
            )}
          </h1>
          <div className="flex gap-4 shrink-0 text-[10px] text-gray-500 text-center pt-0.5">
            <button type="button" onClick={onHeart} className="flex flex-col items-center gap-0.5">
              <HeartIcon filled={wished} size={18} />
              Wishlist
            </button>
            <button type="button" className="flex flex-col items-center gap-0.5">
              <ShareIcon />
              Share
            </button>
          </div>
        </div>

        {/* Price */}
        <div className="flex items-center gap-2 mt-2">
          <span className="text-2xl font-bold text-gray-900">{formatINR(price)}</span>
          {mrp > price && <span className="text-sm text-gray-400 line-through">{formatINR(mrp)}</span>}
          {discount > 0 && <span className="text-sm font-semibold text-meesho-green">{discount}% off</span>}
          <span className="text-gray-400"><InfoIcon /></span>
        </div>
 
        {/* UPI Offer */}
        <div className="mt-3 bg-meesho-surface rounded-md px-3 py-2 flex items-center gap-2 text-[13px]">
          <span className="text-base">🇮🇳</span>
          <span className="text-gray-800">UPI Offer applied for you!!</span>
        </div>

        {/* Rating */}
        <div className="flex items-center gap-2 mt-3">
          <span className="meesho-rating">{rating} <span className="text-[9px]">★</span></span>
          <span className="text-xs text-gray-600">({reviews?.total?.toLocaleString("en-IN")})</span>
          <span className="text-xs text-gray-500 ml-2">{brandName} Assured</span>
        </div>

        {/* Select Size */}
        <div className="mt-4">
          <div className="text-sm font-semibold text-gray-900 mb-2">Select Size</div>
          <div className="flex flex-wrap gap-2">
            {sizeOptions.map((s) => (
              <span key={s} className={`px-4 py-1.5 rounded-full border text-sm ${s === prefSize ? "border-meesho-pink text-meesho-pink" : "border-gray-300 text-gray-700"}`}>
                {s}
              </span>
            ))}
          </div>
        </div>

        {/* Sold by — clicking opens the vendor's store (all their products, category-filterable) */}
        <Link href={`/vendor/${product.vendor}`} className="mt-4 flex items-center gap-2 text-[13px]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-500">
            <path d="M3 9 12 3l9 6v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          <span className="text-gray-500">Sold by</span>
          <span className="font-semibold text-gray-900 uppercase">{product.vendor_name || product.vendor}</span>
          <span className="meesho-rating">{rating} <span className="text-[9px]">★</span></span>
          <span className="text-gray-300 ml-auto">›</span>
        </Link>

        {/* Product Highlights (attributes grid) */}
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Product Highlights</h3>
            <button type="button" className="text-[11px] text-meesho-pink font-semibold" onClick={() => navigator.clipboard?.writeText(JSON.stringify(product.attributes, null, 2))}>
              COPY
            </button>
          </div>
          {product.attributes?.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 text-[13px]">
              {product.attributes.map((a, i) => (
                <div key={i} className="flex gap-2">
                  <span className="text-gray-500">{a.attr_name}</span>
                  <span className="text-gray-900 font-medium">{a.attr_value}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 mt-2">No additional details.</p>
          )}
        </div>

        {/* Description */}
        {product.description && (
          <div className="mt-5 text-sm text-gray-600 leading-relaxed">
            <div className="font-semibold text-gray-800 mb-1">Description</div>
            <RichText html={product.description} />
          </div>
        )}

        {/* Free Delivery / COD / Returns */}
        <div className="mt-5 bg-white border border-gray-100 rounded-lg p-3 space-y-2 text-[13px] text-gray-700">
          <div className="flex items-center gap-2"><span className="text-meesho-green">✓</span> Free Delivery on this order</div>
          <div className="flex items-center gap-2"><span className="text-meesho-green">✓</span> Cash on Delivery available</div>
          <div className="flex items-center gap-2"><span className="text-meesho-green">✓</span> 7 Days Easy Returns</div>
          <div className="flex items-center gap-2"><span className="text-meesho-green">✓</span> In stock: {product.stock_qty} units</div>
        </div>

        {/* Customer Ratings & Reviews */}
        {reviews && (
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Customer Ratings & Reviews</h3>
            <div className="flex gap-4 items-start">
              <div className="w-24 h-24 rounded-md bg-meesho-green text-white flex flex-col items-center justify-center shrink-0">
                <div className="text-2xl font-bold">{reviews.rating} <span className="text-sm">★</span></div>
                <div className="text-[10px] text-white/90">{reviews.total.toLocaleString("en-IN")} ratings</div>
                <div className="text-[10px] text-white/90">{Math.round(reviews.total * 0.4).toLocaleString("en-IN")} reviews</div>
              </div>
              <div className="flex-1 space-y-1.5">
                {breakRow("Very Good", reviews.veryGood.toLocaleString("en-IN"), (reviews.veryGood / reviews.total) * 100, "bg-meesho-green")}
                {breakRow("Good", reviews.good.toLocaleString("en-IN"), (reviews.good / reviews.total) * 100, "bg-green-400")}
                {breakRow("Ok-Ok", reviews.ok.toLocaleString("en-IN"), (reviews.ok / reviews.total) * 100, "bg-yellow-400")}
                {breakRow("Bad", reviews.bad.toLocaleString("en-IN"), (reviews.bad / reviews.total) * 100, "bg-orange-400")}
                {breakRow("Very Bad", reviews.veryBad.toLocaleString("en-IN"), (reviews.veryBad / reviews.total) * 100, "bg-meesho-red")}
              </div>
            </div>
            {/* Sample review */}
            <div className="mt-4 border border-gray-100 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-meesho-green text-white text-[10px] flex items-center justify-center font-bold">5★</span>
                <span className="text-[13px] font-semibold text-gray-900">Very Good</span>
                <span className="text-[11px] text-gray-400 ml-auto">Posted on {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
              <p className="text-[13px] text-gray-700 mt-1.5">Very good product and really good value for the money.</p>
              <p className="text-[11px] text-gray-500 mt-1">- {brandName} Verified Buyer</p>
              <div className="flex items-center gap-1 text-[11px] text-gray-500 mt-1">
                <span>👍</span> Helpful (74)
              </div>
            </div>
            <Link href={`/product/${product.name}/reviews`} className="mt-3 flex items-center justify-center text-[12px] font-semibold text-meesho-pink border border-gray-200 rounded-md py-2">
              VIEW ALL REVIEWS <span className="ml-1">→</span>
            </Link>
          </div>
        )}

        {/* You might also like */}
        {related.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">You might also like</h3>
              <span className="text-[10px] text-gray-400">Ad</span>
            </div>
            <div className="flex gap-3 mt-3 overflow-x-auto no-scrollbar pb-2">
              {related.map((p) => {
                const rp = Number(p.price) || 0;
                const rm = Number(p.mrp) || 0;
                const rd = rm > rp ? Math.round(((rm - rp) / rm) * 100) : 0;
                return (
                  <Link key={p.name} href={`/product/${p.name}`} className="w-32 shrink-0">
                    <div className="aspect-square bg-gray-50 rounded overflow-hidden">
                      {resolveFileUrl(p.image) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={resolveFileUrl(p.image)} alt={p.product_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300 text-2xl">🛍️</div>
                      )}
                    </div>
                    <div className="mt-1.5 text-[11px] text-gray-700 line-clamp-2">{p.product_name}</div>
                    <div className="text-[12px] font-bold text-gray-900 mt-0.5">
                      {formatINR(rp)} {rd > 0 && <span className="text-[10px] font-semibold text-meesho-green">{rd}% off</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop CTA (inline) */}
        <div className="hidden md:flex mt-6 gap-3">
          <button
            onClick={() => handleAdd()}
            disabled={product.stock_qty <= 0}
            className={`flex-1 py-3 rounded-md font-semibold transition-colors ${
              product.stock_qty <= 0
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : added
                ? "bg-meesho-green text-white"
                : "bg-meesho-pink text-white hover:bg-meesho-pink-bright"
            }`}
          >
            {product.stock_qty <= 0 ? "Out of Stock" : added ? "✓ Added to Cart" : "Add to Cart"}
          </button>
          <button
            onClick={() => handleAdd(true)}
            disabled={product.stock_qty <= 0}
            className="flex-1 py-3 rounded-md font-semibold bg-meesho-yellow text-gray-900 hover:brightness-95 transition disabled:opacity-50"
          >
            Buy Now
          </button>
        </div>
      </div>

      {/* Mobile sticky CTA bar — Go to Cart (outline) + Buy Now (solid), Meesho pattern */}
      <div className="md:hidden fixed bottom-14 left-0 right-0 z-40 bg-white border-t border-gray-200 px-3 py-2.5 flex gap-3 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <button
          onClick={() => handleAdd()}
          disabled={product.stock_qty <= 0}
          className={`flex-1 py-2.5 rounded-md font-semibold border-2 transition-colors ${
            product.stock_qty <= 0
              ? "border-gray-200 text-gray-400 cursor-not-allowed"
              : added
              ? "border-meesho-green text-meesho-green"
              : "border-meesho-pink text-meesho-pink bg-white"
          }`}
        >
          {product.stock_qty <= 0 ? "Out of Stock" : added ? "✓ Added" : "Add to Cart"}
        </button>
        <button
          onClick={() => handleAdd(true)}
          disabled={product.stock_qty <= 0}
          className="flex-1 py-2.5 rounded-md font-semibold bg-meesho-pink text-white hover:bg-meesho-pink-bright transition disabled:opacity-50"
        >
          Buy Now
        </button>
      </div>

      {/* Meesho SELECT PREFERENCES bottom sheet (size + easy returns) */}
      {prefsOpen && product && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center" onClick={() => setPrefsOpen(false)}>
          <div
            className="bg-white w-full max-w-md rounded-t-2xl p-4 pb-5 animate-[slideUp_0.25s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-bold text-gray-900">SELECT PREFERENCES</h2>
              <button type="button" onClick={() => setPrefsOpen(false)} className="text-gray-400 text-xl leading-none">×</button>
            </div>

            {/* Size */}
            <div className="mt-3">
              <div className="text-[12px] font-semibold text-gray-700 mb-1.5">Select Size</div>
              <div className="flex flex-wrap gap-2">
                {sizeOptions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPrefSize(s)}
                    className={`px-4 py-1.5 rounded-full border text-[13px] ${
                      prefSize === s ? "border-meesho-purple text-meesho-purple bg-meesho-purple/5" : "border-gray-300 text-gray-600"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Variant (colour) */}
            {variantOptions.length > 1 && (
              <div className="mt-4">
                <div className="text-[12px] font-semibold text-gray-700 mb-1.5">Select Variant</div>
                <div className="flex flex-wrap gap-2">
                  {variantOptions.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => setPrefVariant(v.name)}
                      className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border text-[13px] ${
                        prefVariant === v.name ? "border-meesho-purple text-meesho-purple bg-meesho-purple/5" : "border-gray-300 text-gray-600"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: v.hex }} />
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Easy returns */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-[12px] font-semibold text-gray-700">Do you want Easy Returns?</div>
                <button type="button" className="text-[11px] text-meesho-purple font-semibold">VIEW DETAILS</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {/* YES */}
                <button
                  type="button"
                  onClick={() => setPrefReturns("yes")}
                  className={`relative text-left rounded-lg border p-2.5 ${
                    prefReturns === "yes" ? "border-meesho-purple" : "border-gray-200"
                  }`}
                >
                  {prefReturns === "yes" && (
                    <span className="absolute top-1 right-1 text-meesho-purple">✓</span>
                  )}
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-1 py-0.5 rounded">YES</span>
                  </div>
                  <div className="text-[11px] text-gray-500 mt-1.5 leading-snug">All issue easy returns allowed.</div>
                  <div className="text-sm font-bold text-gray-900 mt-1.5">₹{Number(product.price).toLocaleString("en-IN")}</div>
                </button>
                {/* NO */}
                <button
                  type="button"
                  onClick={() => setPrefReturns("no")}
                  className={`relative text-left rounded-lg border p-2.5 ${
                    prefReturns === "no" ? "border-meesho-purple" : "border-gray-200"
                  }`}
                >
                  {prefReturns === "no" && (
                    <span className="absolute top-1 right-1 text-meesho-purple">✓</span>
                  )}
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-1 py-0.5 rounded">NO</span>
                  </div>
                  <div className="text-[11px] text-gray-500 mt-1.5 leading-snug">Only wrong/defect item returns allowed.</div>
                  <div className="text-sm font-bold text-gray-900 mt-1.5">₹{Math.max(1, Math.round((Number(product.price) || 0) * 0.88)).toLocaleString("en-IN")}</div>
                  <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-meesho-green bg-green-50 rounded px-1.5 py-0.5">
                    ✓ Special Offer | Save ₹{Math.max(1, (Number(product.price) || 0) - Math.max(1, Math.round((Number(product.price) || 0) * 0.88)))}
                  </div>
                </button>
              </div>
            </div>

            {/* Confirm */}
            <button
              type="button"
              onClick={confirmPrefs}
              className="mt-4 w-full py-2.5 rounded-md bg-meesho-purple text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              Buy Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
