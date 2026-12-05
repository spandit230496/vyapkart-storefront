"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { getCurrentUser } from "@/lib/api";
import { useStorefrontBrand } from "@/lib/storefront-brand";

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="19" cy="21" r="1.5" />
      <path d="M2.5 3h2l2.4 12.4a2 2 0 0 0 2 1.6h9.6a2 2 0 0 0 2-1.6L22 7H6" />
    </svg>
  );
}

function HeartIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={filled ? "#fff" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

export default function Header() {
  const { count } = useCart();
  const { count: wishCount } = useWishlist();
  const { config } = useStorefrontBrand();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [user, setUser] = useState<string | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);

  useMemo(() => {
    // Resolve current user lazily (guest = null). Fire-and-forget.
    getCurrentUser()
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setUserLoaded(true));
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/");
  };

  const firstName = user ? user.split("@")[0] : null;

  const searchBar = (
    <form onSubmit={submitSearch} className="w-full">
      <div className="flex items-center bg-white rounded-md overflow-hidden border border-gray-200">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for products, brands and more"
          className="flex-1 px-4 py-2 text-sm text-gray-800 outline-none placeholder:text-gray-400"
        />
        <button type="submit" className="px-4 py-2 text-meesho-pink hover:bg-gray-50" aria-label="Search">
          <SearchIcon />
        </button>
      </div>
    </form>
  );

  return (
    <>
      {/* Desktop header — two tiers: row 1 logo + actions, row 2 full-width search */}
      <header className="hidden md:block bg-[#87ceeb] sticky top-0 z-40">
        {/* Row 1: logo left, nav actions right */}
        <div className="flex items-center justify-between gap-6 px-4 lg:px-8 py-3">
          <Link href="/" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={config.brand_logo || "/vyapkart-logo-tight.png"}
              alt={config.brand_name || "Vyapkart"}
              className="w-[170px] h-auto"
            />
          </Link>
          <div className="flex items-center gap-5 text-[#1a3b7a] shrink-0">
            <div className="flex items-center gap-2 cursor-pointer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="6" y="2" width="12" height="20" rx="2" />
                <path d="M11 18h2" />
              </svg>
              <span className="text-sm font-medium">Download App</span>
            </div>
            <Link href="/wholesale" className="flex items-center gap-2 cursor-pointer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <path d="M9 22V12h6v10" />
              </svg>
              <span className="text-sm font-medium">Wholesale</span>
            </Link>
            <Link href="/become-a-seller" className="flex items-center gap-2 cursor-pointer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span className="text-sm font-medium">Become a Supplier</span>
            </Link>
            <Link href="/account" className="flex items-center gap-2 cursor-pointer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span className="text-sm font-medium">{userLoaded && user ? firstName : "Login"}</span>
            </Link>
            <Link href="/wishlist" className="relative flex items-center gap-2 cursor-pointer" aria-label="Wishlist">
              <HeartIcon />
              <span className="text-sm font-medium">Wishlist</span>
              {wishCount > 0 && (
                <span className="absolute -top-2.5 -right-2.5 bg-meesho-yellow text-black text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center pop-in">
                  {wishCount}
                </span>
              )}
            </Link>
            <Link href="/cart" className="relative flex items-center gap-2 cursor-pointer">
              <CartIcon />
              <span className="text-sm font-medium">Cart</span>
              {count > 0 && (
                <span className="absolute -top-2.5 -right-2.5 bg-meesho-yellow text-black text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center pop-in">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
        {/* Row 2: full-width search bar (Meesho layout) */}
        <div className="px-4 lg:px-8 pb-3 max-w-6xl mx-auto w-full">{searchBar}</div>
      </header>

      {/* Mobile header — logo + heart + cart row, then full-width search bar */}
      <header className="md:hidden sticky top-0 z-40 bg-[#87ceeb]">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <Link href="/" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={config.brand_logo || "/vyapkart-logo-tight.png"}
              alt={config.brand_name || "Vyapkart"}
              className="w-[120px] h-auto"
            />
          </Link>
          <div className="flex-1" />
          <Link href="/wishlist" className="relative text-[#1a3b7a] shrink-0" aria-label="Wishlist">
            <HeartIcon />
            {wishCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-meesho-yellow text-black text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center pop-in">
                {wishCount}
              </span>
            )}
          </Link>
          <Link href="/cart" className="relative text-[#1a3b7a] shrink-0" aria-label="Cart">
            <CartIcon />
            {count > 0 && (
              <span className="absolute -top-2 -right-2 bg-meesho-yellow text-black text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center pop-in">
                {count}
              </span>
            )}
          </Link>
        </div>
        {/* Full-width search bar (Meesho layout) */}
        <div className="px-3 pb-2.5">{searchBar}</div>
      </header>
    </>
  );
}
