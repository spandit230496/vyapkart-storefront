"use client";

import Link from "next/link";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import { resolveFileUrl } from "@/lib/api";

/**
 * Homepage "Wholesale Vendors" section, fed by Vyapkart Settings → Storefront
 * Branding via the wholesale-enabled vendors query. Renders nothing when no
 * wholesale vendors are configured.
 *
 * The vendor grid uses auto-fill so cards STRETCH to fill the full row width
 * regardless of how many vendors exist — 2 vendors fill the whole row evenly
 * instead of leaving a huge empty gap on the right. On mobile it is a swipeable
 * horizontal row of fixed-width cards.
 */
export default function WholesaleVendors() {
  const { config, loading } = useStorefrontBrand();
  const vendors = config.wholesale_vendors || [];

  if (loading || vendors.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-3 lg:px-6 mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900">Wholesale Vendors</h2>
        <span className="text-xs text-gray-500">Buy in bulk at wholesale prices</span>
      </div>
      {/* Mobile: swipeable row. md+: auto-fit grid so cards STRETCH to fill the
          row (empty tracks collapse — 2 vendors span the full width evenly). */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar md:grid md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
        {vendors.map((v) => (
          <Link
            key={v.name}
            href={`/vendor/${encodeURIComponent(v.name)}`}
            className="shrink-0 w-40 md:w-auto flex flex-col items-center gap-2 bg-white border border-gray-100 rounded-lg p-4 hover:border-meesho-pink transition-colors"
          >
            <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center overflow-hidden border border-gray-100">
              {v.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveFileUrl(v.logo)} alt={v.vendor_name} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <span className="text-xl font-bold text-meesho-pink">{(v.vendor_name || "W")[0].toUpperCase()}</span>
              )}
            </div>
            <span className="text-[11px] text-gray-700 text-center leading-tight line-clamp-2">{v.vendor_name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
