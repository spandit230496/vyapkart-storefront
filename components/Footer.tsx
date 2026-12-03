"use client";

import Link from "next/link";
import { useStorefrontBrand } from "@/lib/storefront-brand";

export default function Footer() {
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const tagline = config.brand_tagline || "India's multi-vendor marketplace. Buy from trusted sellers, get doorstep delivery.";
  return (
    <footer className="hidden md:block bg-meesho-slate text-white mt-10">
      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-4 gap-8 text-sm">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.brand_logo || "/vyapkart-logo-tight.png"} alt={brandName} className="w-[160px] h-auto mb-3" />
          <p className="text-gray-300 leading-relaxed">{tagline}</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-white">Shop</h4>
          <ul className="space-y-2 text-gray-300">
            <li className="hover:text-white cursor-pointer">Top Products</li>
            <li className="hover:text-white cursor-pointer">New Arrivals</li>
            <li className="hover:text-white cursor-pointer">Best Sellers</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-white">Sell</h4>
          <ul className="space-y-2 text-gray-300">
            <li className="hover:text-white cursor-pointer">
              <Link href="/become-a-seller">Become a Supplier</Link>
            </li>
            <li className="hover:text-white cursor-pointer">
              <Link href="http://75.119.146.124:8003/desk">Vendor Portal</Link>
            </li>
            <li className="hover:text-white cursor-pointer">Supplier Policy</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-white">Support</h4>
          <ul className="space-y-2 text-gray-300">
            <li className="hover:text-white cursor-pointer">
              <Link href="/help">Help Center</Link>
            </li>
            <li className="hover:text-white cursor-pointer">
              <Link href="/refer">Refer &amp; Earn</Link>
            </li>
            <li className="hover:text-white cursor-pointer">Return Policy</li>
            <li className="hover:text-white cursor-pointer">
              <Link href="/help">Contact Us</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-gray-400">
        © 2026 {brandName}. All rights reserved.
      </div>
    </footer>
  );
}
