import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiFetch, errorMessage } from "../lib/api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import type { Cart } from "../types";

interface CartContextType {
  cart: Cart | null;
  itemCount: number;
  subtotal: number;
  loading: boolean;
  /** Item ids with a request in flight (used to disable their controls). */
  busyIds: ReadonlySet<string>;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (productId: string, quantity?: number) => Promise<boolean>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [isOpen, setIsOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      setCart(await apiFetch<Cart>("/cart"));
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't load your cart."));
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    if (user) void refreshCart();
    else {
      setCart(null);
      setIsOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Close the drawer whenever the route changes.
  useEffect(() => setIsOpen(false), [location.pathname]);

  const requireLogin = useCallback(
    (message: string) => {
      toast.info(message);
      navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
    },
    [navigate, location.pathname, location.search, toast]
  );

  const withBusy = useCallback(async (id: string, fn: () => Promise<void>) => {
    setBusyIds((s) => new Set(s).add(id));
    try {
      await fn();
    } finally {
      setBusyIds((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  }, []);

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      if (!user) {
        requireLogin("Sign in to add items to your cart.");
        return false;
      }
      try {
        const next = await apiFetch<Cart>("/cart/items", { method: "POST", body: JSON.stringify({ productId, quantity }) });
        setCart(next);
        toast.success("Added to your cart", { label: "View cart", onClick: () => setIsOpen(true) });
        return true;
      } catch (err) {
        toast.error(errorMessage(err, "Couldn't add this item."));
        return false;
      }
    },
    [user, requireLogin, toast]
  );

  const updateItem = useCallback(
    (itemId: string, quantity: number) =>
      withBusy(itemId, async () => {
        try {
          setCart(await apiFetch<Cart>(`/cart/items/${itemId}`, { method: "PATCH", body: JSON.stringify({ quantity }) }));
        } catch (err) {
          toast.error(errorMessage(err, "Couldn't update the quantity."));
        }
      }),
    [withBusy, toast]
  );

  const removeItem = useCallback(
    (itemId: string) =>
      withBusy(itemId, async () => {
        try {
          setCart(await apiFetch<Cart>(`/cart/items/${itemId}`, { method: "DELETE" }));
        } catch (err) {
          toast.error(errorMessage(err, "Couldn't remove this item."));
        }
      }),
    [withBusy, toast]
  );

  const value = useMemo<CartContextType>(
    () => ({
      cart,
      itemCount: cart?.itemCount ?? 0,
      subtotal: cart?.subtotal ?? 0,
      loading,
      busyIds,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addToCart,
      updateItem,
      removeItem,
      refreshCart,
    }),
    [cart, loading, busyIds, isOpen, addToCart, updateItem, removeItem, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
};
