"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyWholesaleEnquiries, resolveFileUrl, type WholesaleEnquiry } from "@/lib/api";

const STATUS_STYLES: Record<string, string> = {
  New: "bg-blue-50 text-blue-600 border-blue-200",
  Contacted: "bg-amber-50 text-amber-600 border-amber-200",
  Closed: "bg-gray-50 text-gray-600 border-gray-200",
  Converted: "bg-green-50 text-green-600 border-green-200",
};

export default function MyEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<WholesaleEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await getMyWholesaleEnquiries();
        if (alive) setEnquiries(data || []);
      } catch (err: any) {
        if (alive) setError(err?.message || "Could not load your enquiries.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8">
      {/* Header */}
      <div className="bg-meesho-pink text-white px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link href="/account" className="text-white text-2xl leading-none" aria-label="Back">‹</Link>
          <h1 className="text-lg font-bold">My Enquiries</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-6 h-6 border-2 border-gray-300 border-t-meesho-pink rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-16 text-sm text-gray-500">{error}</div>
        ) : enquiries.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-3">📋</div>
            <p className="text-gray-700 font-semibold">No enquiries yet</p>
            <p className="text-sm text-gray-500 mt-1">Submit a "Get Best Price" requirement on the Wholesale tab.</p>
            <Link
              href="/wholesale"
              className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-meesho-pink text-white text-sm font-semibold"
            >
              Browse Wholesale
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {enquiries.map((e) => (
              <div key={e.name} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center gap-3 p-3">
                  <div className="w-14 h-14 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                    {e.product_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveFileUrl(e.product_image)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">🛍️</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-gray-900 truncate">{e.product_name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      Qty {e.quantity} {e.unit}
                      {e.vendor_name ? ` · ${e.vendor_name}` : ""}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">{e.creation}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-semibold border ${
                      STATUS_STYLES[e.status] || "bg-gray-50 text-gray-600 border-gray-200"
                    }`}
                  >
                    {e.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
