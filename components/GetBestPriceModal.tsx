"use client";

import { useState } from "react";
import { submitWholesaleEnquiry, resolveFileUrl, type WholesaleProduct } from "@/lib/api";
import { formatINR } from "@/lib/format";

const UNITS = ["Pieces", "Kg", "Gram", "Metre", "Sq ft", "Box", "Bag", "Set", "Dozen", "Other"];

/**
 * IndiaMART-style "Get Best Price" requirement form. Opens as a modal from a
 * wholesale product card's Best Price button. Fields: product (pre-filled),
 * quantity required + unit, your name, mobile, city, message. Submits a
 * Vyapkart Wholesale Enquiry.
 */
export default function GetBestPriceModal({
  product,
  onClose,
}: {
  product: WholesaleProduct;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("Pieces");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    if (!quantity || Number(quantity) <= 0) {
      setError("Please enter the quantity you require.");
      return;
    }
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!/^[0-9+\-\s]{10,15}$/.test(mobile.trim())) {
      setError("Please enter a valid mobile number.");
      return;
    }
    setSubmitting(true);
    try {
      await submitWholesaleEnquiry({
        product: product.name,
        quantity: Number(quantity),
        unit,
        customer_name: name.trim(),
        mobile: mobile.trim(),
        city: city.trim(),
        message: message.trim(),
      });
      setDone(true);
    } catch (err: any) {
      setError(err?.message || "Could not submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40 p-0 md:p-4" onClick={onClose}>
      <div
        className="bg-white w-full md:max-w-md rounded-t-2xl md:rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
              {product.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveFileUrl(product.image)} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-lg">🛍️</div>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-gray-900 truncate">{product.product_name}</div>
              <div className="text-xs text-gray-500">
                {formatINR(product.wholesale_price)}/unit{product.wholesale_moq > 0 ? ` · MOQ ${product.wholesale_moq}` : ""}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl leading-none shrink-0" aria-label="Close">
            ×
          </button>
        </div>

        {done ? (
          <div className="px-6 py-10 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-green-100 text-green-600 flex items-center justify-center text-2xl mb-3">✓</div>
            <div className="text-base font-bold text-gray-900">Requirement submitted!</div>
            <p className="text-sm text-gray-500 mt-1">The seller will contact you shortly with the best price.</p>
            <button type="button" onClick={onClose} className="mt-5 w-full py-2.5 rounded-lg bg-meesho-pink text-white text-sm font-semibold">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="px-4 py-4 space-y-3">
            {/* Quantity required + unit */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-gray-600 mb-1 block">Quantity Required *</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-gray-600 mb-1 block">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink bg-white"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Name + mobile */}
            <div>
              <label className="text-[11px] font-semibold text-gray-600 mb-1 block">Your Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-600 mb-1 block">Mobile Number *</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-600 mb-1 block">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City (optional)"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-600 mb-1 block">Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell the seller about your requirement (optional)"
                rows={2}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-meesho-pink resize-none"
              />
            </div>

            {error && <div className="text-xs text-meesho-red bg-red-50 rounded px-2.5 py-2">{error}</div>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-meesho-pink text-white text-sm font-bold hover:bg-meesho-pink-bright disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Get Best Price"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
