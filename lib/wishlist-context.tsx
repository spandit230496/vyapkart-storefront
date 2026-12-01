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
import { getCurrentUser, getWishlistNames, toggleWishlist as apiToggle, removeFromWishlist as apiRemove } from "@/lib/api";

interface WishlistContextValue {
  /** Set of product names currently wishlisted (for tile heart state). */
  names: Set<string>;
  /** Number of wishlisted items (for header/account badge). */
  count: number;
  /** Whether a product is in the wishlist. */
  isWishlisted: (product: string) => boolean;
  /** Toggle a product. Returns the new `added` state. Guests get redirected to login by the caller. */
  toggle: (product: string) => Promise<{ added: boolean }>;
  /** Remove a product (used from the wishlist page). */
  remove: (product: string) => Promise<void>;
  /** Refresh from the server (called after login/logout). */
  refresh: () => Promise<void>;
  /** Whether the wishlist has loaded for the current session (avoids flash). */
  ready: boolean;
  /** Whether the user is logged in (guests have an empty wishlist). */
  loggedIn: boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [names, setNames] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const user = await getCurrentUser();
      if (!user) {
        setNames(new Set());
        setLoggedIn(false);
        setReady(true);
        return;
      }
      setLoggedIn(true);
      const res = await getWishlistNames();
      setNames(new Set(res.names || []));
    } catch {
      setNames(new Set());
      setLoggedIn(false);
    } finally {
      setReady(true);
    }
  }, []);

  // Load once on mount; reload whenever the session user may have changed
  // (login/logout are routed through the account page, which navigates away,
  // so a mount on return re-fetches).
  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (product: string) => {
      const res = await apiToggle(product);
      setNames((prev) => {
        const next = new Set(prev);
        if (res.added) next.add(product);
        else next.delete(product);
        return next;
      });
      return { added: res.added };
    },
    []
  );

  const remove = useCallback(async (product: string) => {
    const res = await apiRemove(product);
    setNames((prev) => {
      const next = new Set(prev);
      next.delete(product);
      return next;
    });
    if (!res.removed) throw new Error("Item is not in your wishlist.");
  }, []);

  const isWishlisted = useCallback((product: string) => names.has(product), [names]);

  const value = useMemo(
    () => ({ names, count: names.size, isWishlisted, toggle, remove, refresh, ready, loggedIn }),
    [names, isWishlisted, toggle, remove, refresh, ready, loggedIn]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
