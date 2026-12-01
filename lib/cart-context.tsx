"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, CartItemPrefs, Product } from "@/lib/api";

const STORAGE_KEY = "mrsdeal_cart_v1";
const LEGACY_STORAGE_KEY = "vyapkart_cart_v1";

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  mrpTotal: number;
  discount: number;
  addItem: (product: Product, qty?: number, prefs?: CartItemPrefs) => void;
  removeItem: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
  /** Merge fresh product data (e.g. image backfilled from getProduct) into an existing item. */
  patchProduct: (product: Product) => void;
  clear: () => void;
  isReady: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isReady, setIsReady] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // Migrate from the legacy (old brand) key so existing carts are preserved.
        const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
          localStorage.setItem(STORAGE_KEY, legacy);
          localStorage.removeItem(LEGACY_STORAGE_KEY);
          raw = legacy;
        }
      }
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    setIsReady(true);
  }, []);

  // Persist on change
  useEffect(() => {
    if (!isReady) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, isReady]);

  const addItem = useCallback((product: Product, qty = 1, prefs?: CartItemPrefs) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.name === product.name);
      // Effective price/mrp: preference can change the unit price (e.g. restricted returns ₹87).
      const effPrice = prefs?.price ?? product.price;
      const effMrp = prefs?.mrp ?? product.mrp;
      if (existing) {
        return prev.map((i) =>
          i.product.name === product.name
            ? {
                ...i,
                qty: Math.min(i.qty + qty, product.stock_qty || 99),
                prefs: { ...(i.prefs || {}), ...(prefs || {}), price: effPrice, mrp: effMrp },
              }
            : i
        );
      }
      return [
        ...prev,
        {
          product,
          qty: Math.min(qty, product.stock_qty || 99),
          prefs: { ...(prefs || {}), price: effPrice, mrp: effMrp },
        },
      ];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.name !== productId));
  }, []);

  const patchProduct = useCallback((product: Product) => {
    setItems((prev) =>
      prev.map((i) =>
        i.product.name === product.name
          ? { ...i, product: { ...i.product, ...product } }
          : i
      )
    );
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setItems((prev) =>
      prev
        .map((i) =>
          i.product.name === productId
            ? { ...i, qty: Math.max(1, Math.min(qty, i.product.stock_qty || 99)) }
            : i
        )
        .filter((i) => i.qty > 0)
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const { count, subtotal, mrpTotal, discount } = useMemo(() => {
    let c = 0;
    let sub = 0;
    let mrp = 0;
    for (const i of items) {
      c += i.qty;
      sub += i.qty * (Number(i.prefs?.price ?? i.product.price) || 0);
      mrp += i.qty * (Number(i.prefs?.mrp ?? i.product.mrp) || 0);
    }
    return { count: c, subtotal: sub, mrpTotal: mrp, discount: mrp - sub };
  }, [items]);

  const value = useMemo(
    () => ({ items, count, subtotal, mrpTotal, discount, addItem, removeItem, setQty, patchProduct, clear, isReady }),
    [items, count, subtotal, mrpTotal, discount, addItem, removeItem, setQty, patchProduct, clear, isReady]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
