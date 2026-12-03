"use client";

import InfoPage from "@/components/InfoPage";
import { useStorefrontBrand } from "@/lib/storefront-brand";

export default function LegalPage() {
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  return (
    <InfoPage title="Legal and Policies" icon="📜">
      <div className="space-y-3">
        <div>
          <h2 className="font-semibold text-gray-800 mb-1">Terms of Service</h2>
          <p>By using {brandName} you agree to purchase products from independent sellers. Products are sold by the listed seller, not {brandName}. Prices include applicable taxes unless stated otherwise.</p>
        </div>
        <div>
          <h2 className="font-semibold text-gray-800 mb-1">Privacy Policy</h2>
          <p>We collect only the information needed to process your orders (name, phone, delivery address) and never sell your personal data. OTP-based logins keep your account secure.</p>
        </div>
        <div>
          <h2 className="font-semibold text-gray-800 mb-1">Return &amp; Refund Policy</h2>
          <p>Most products are eligible for 7-day easy returns. Refunds are processed to your original payment method or bank/UPI within 5-7 business days after the return is picked up.</p>
        </div>
        <div>
          <h2 className="font-semibold text-gray-800 mb-1">Seller Terms</h2>
          <p>Sellers list products, fulfill orders, and receive payouts through the {brandName} Vendor Portal. {brandName} charges a commission on each fulfilled sale.</p>
        </div>
      </div>
    </InfoPage>
  );
}
