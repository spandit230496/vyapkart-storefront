"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatINR } from "@/lib/format";
import { useStorefrontBrand } from "@/lib/storefront-brand";

function SuccessContent() {
  const sp = useSearchParams();
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const order = sp.get("order") || "";
  const pub = sp.get("pub") || "";
  const total = sp.get("total") || "0";

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <div className="w-20 h-20 mx-auto rounded-full bg-meesho-green flex items-center justify-center mb-5 pop-in">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Order placed successfully!</h1>
      <p className="text-gray-500 mb-1">Thank you for shopping with {brandName}.</p>
      <p className="text-sm text-gray-600 mb-6">
        Order <span className="font-semibold text-gray-900">{pub || order}</span> · Total{" "}
        <span className="font-semibold text-gray-900">{formatINR(total)}</span>
      </p>
      {pub && (
        <p className="text-[11px] text-gray-400 mb-6 font-mono">
          Internal order ID: {order}
        </p>
      )}
      <div className="flex gap-3 justify-center">
        <Link href="/orders" className="px-6 py-3 rounded-md font-semibold bg-meesho-pink text-white hover:bg-meesho-pink-bright">
          View My Orders
        </Link>
        <Link href="/" className="px-6 py-3 rounded-md font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-gray-400">Loading…</div>}>
      <SuccessContent />
    </Suspense>
  );
}
