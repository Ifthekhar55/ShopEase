import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiFetch, errorMessage } from "../lib/api";
import { toProduct } from "../lib/mappers";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import type { Product } from "../types";

interface WishlistContextType {
  items: Product[];
  count: number;
  loading: boolean;
  has: (productId: string) => boolean;
  toggle: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [items, setItems] = useState<Product[]>([]);
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setIds(new Set());
      return;
    }
    let alive = true;
    setLoading(true);
    apiFetch<{ products: unknown[] }>("/wishlist")
      .then((w) => {
        if (!alive) return;
        const products = w.products.map(toProduct);
        setItems(products);
        setIds(new Set(products.map((p) => p.id)));
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user?.id]);

  const toggle = useCallback(
    async (productId: string) => {
      if (!user) {
        toast.info("Sign in to save items to your wishlist.");
        navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
        return;
      }
      const wasSaved = ids.has(productId);
      // Optimistic: flip immediately, roll back if the request fails.
      setIds((s) => {
        const next = new Set(s);
        if (wasSaved) next.delete(productId);
        else next.add(productId);
        return next;
      });
      if (wasSaved) setItems((list) => list.filter((p) => p.id !== productId));

      try {
        const res = await apiFetch<{ wishlist: { products: unknown[] } }>(`/wishlist/${productId}`, {
          method: wasSaved ? "DELETE" : "PUT",
        });
        const products = res.wishlist.products.map(toProduct);
        setItems(products);
        setIds(new Set(products.map((p) => p.id)));
        toast.success(wasSaved ? "Removed from your wishlist" : "Saved to your wishlist", wasSaved ? undefined : { label: "View", to: "/wishlist" });
      } catch (err) {
        setIds((s) => {
          const next = new Set(s);
          if (wasSaved) next.add(productId);
          else next.delete(productId);
          return next;
        });
        toast.error(errorMessage(err, "Couldn't update your wishlist."));
      }
    },
    [user, ids, navigate, location.pathname, location.search, toast]
  );

  const value = useMemo<WishlistContextType>(
    () => ({ items, count: ids.size, loading, has: (id) => ids.has(id), toggle }),
    [items, ids, loading, toggle]
  );
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within WishlistProvider");
  return context;
};
