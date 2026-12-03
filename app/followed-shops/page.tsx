"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getFollowedShops, unfollowShop, type FollowedShop } from "@/lib/api";
import { useStorefrontBrand } from "@/lib/storefront-brand";

export default function FollowedShopsPage() {
  const router = useRouter();
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const [shops, setShops] = useState<FollowedShop[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [confirmShop, setConfirmShop] = useState<FollowedShop | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    setLoading(true);
    getFollowedShops()
      .then((r) => {
        setShops(r.shops || []);
        setLoggedIn(true);
      })
      .catch(() => setLoggedIn(false))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doUnfollow = async () => {
    if (!confirmShop) return;
    setBusy(true);
    try {
      await unfollowShop(confirmShop.vendor);
      setShops((prev) => prev.filter((s) => s.vendor !== confirmShop.vendor));
      setConfirmShop(null);
    } catch (e: any) {
      alert(e?.message || "Could not unfollow shop");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-400">Loading…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <p className="text-gray-500 mb-4">Please log in to see followed shops.</p>
        <Link href="/account?next=/followed-shops" className="text-meesho-pink font-semibold">Log in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/account" className="hover:text-meesho-pink">Account</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">Followed Shops</span>
      </nav>
      <h1 className="text-lg font-bold text-gray-900 mb-4">Followed Shops</h1>

      {shops.length > 0 ? (
        <div className="space-y-2">
          {shops.map((s) => (
            <div key={s.name} className="flex items-center gap-3 bg-white border border-gray-100 rounded-lg p-3">
              <Link href={`/vendor/${s.vendor}`} className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-meesho-pink-light text-meesho-pink flex items-center justify-center font-bold shrink-0">
                  {(s.vendor_name || s.vendor).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate">{s.vendor_name || s.vendor}</div>
                  <div className="text-xs text-gray-500">{brandName} Seller</div>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setConfirmShop(s)}
                className="text-xs font-semibold text-meesho-red border border-meesho-red/30 rounded px-2.5 py-1.5"
              >
                Unfollow
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🏪</div>
          <p className="text-sm">You haven't followed any shops yet.</p>
          <Link href="/" className="text-meesho-pink font-semibold text-sm inline-block mt-2">Browse shops →</Link>
        </div>
      )}

      {/* Unfollow confirm modal */}
      {confirmShop && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4" onClick={() => setConfirmShop(null)}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl mb-2">🏪</div>
            <h3 className="font-bold text-gray-900 mb-1">Unfollow this shop?</h3>
            <p className="text-[13px] text-gray-500 mb-4">You will stop seeing updates from {confirmShop.vendor_name || confirmShop.vendor}.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmShop(null)} className="flex-1 py-2.5 rounded-md border border-gray-200 text-gray-700 text-sm font-semibold">
                Cancel
              </button>
              <button type="button" onClick={doUnfollow} disabled={busy} className="flex-1 py-2.5 rounded-md bg-meesho-red text-white text-sm font-semibold disabled:opacity-50">
                {busy ? "…" : "Unfollow"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
