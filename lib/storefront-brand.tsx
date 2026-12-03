"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getStorefrontConfig, type StorefrontConfig } from "@/lib/api";

/**
 * Client-side storefront branding context. One fetch, shared by Header,
 * Footer, and the home page (offers carousel + wholesale vendors). Falls back
 * to the bundled Vyapkart brand if the API is unreachable, so the storefront
 * never renders broken.
 */
interface StorefrontBrandContextValue {
  config: StorefrontConfig;
  loading: boolean;
}

const FALLBACK: StorefrontConfig = {
  brand_name: "Vyapkart",
  brand_tagline: "India's multi-vendor marketplace",
  brand_logo: "",
  brand_photo: "",
  favicon: "",
  offers: [],
  wholesale_vendors: [],
  support_email: "",
  support_phone: "",
  support_whatsapp: "",
  help_url: "",
  help_faqs: [],
  referral_enabled: false,
  referral_reward_amount: 0,
  referral_reward_percentage: 0,
  referral_welcome_bonus: 0,
};

const StorefrontBrandContext = createContext<StorefrontBrandContextValue>({
  config: FALLBACK,
  loading: true,
});

export function StorefrontBrandProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<StorefrontConfig>(FALLBACK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getStorefrontConfig()
      .then((c) => {
        if (!alive) return;
        setConfig({ ...FALLBACK, ...c });
      })
      .catch(() => {
        /* keep fallback */
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => ({ config, loading }), [config, loading]);
  return <StorefrontBrandContext.Provider value={value}>{children}</StorefrontBrandContext.Provider>;
}

export function useStorefrontBrand() {
  return useContext(StorefrontBrandContext);
}
