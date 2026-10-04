// client/features/store/model/CartContext.jsx

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useCallback,
  useState,
} from "react";

import { readStorage, writeStorage, clamp } from "@/client/features/store/lib/helpers";
import { getProductById } from "@/client/features/store/services/storeService";

const CartContext = createContext(null);

const LS_CART_KEY = "apexpro.store.cart.v1";

/**
 * Cart item shape (stored in localStorage)
 * {
 *   productId: string,
 *   qty: number,
 *   addedAt: string
 * }
 */
const normalizeCartItem = (item) => {
  if (!item) return null;

  const productId = String(item.productId ?? "");
  const qty = Number(item.qty ?? 1);

  if (!productId) return null;

  return {
    productId,
    qty: clamp(qty, 1, 999),
    addedAt: item.addedAt ?? new Date().toISOString(),
  };
};

const readInitialCart = () => {
  const stored = readStorage(LS_CART_KEY, []);
  if (!Array.isArray(stored)) return [];

  return stored.map(normalizeCartItem).filter(Boolean);
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => readInitialCart());

  // -----------------------------
  // Persist to localStorage
  // -----------------------------
  useEffect(() => {
    writeStorage(LS_CART_KEY, items);
  }, [items]);

  // -------------------------------------------------------
  // Actions
  // -------------------------------------------------------

  /**
   * addToCart(productObject, qty)
   * - "core" function: product obyekti ilə işləyir
   * - stock varsa clamp edir
   */
  const addToCart = useCallback((product, qty = 1) => {
    const productId = String(product?.id ?? "");
    if (!productId) return;

    const requestedQty = clamp(Number(qty || 1), 1, 999);

    // stock clamp (if product has stock)
    const stock = Number(product?.stock ?? 0);
    const maxQty = stock > 0 ? stock : 999;

    setItems((prev) => {
      const existing = prev.find((x) => x.productId === productId);

      // new item
      if (!existing) {
        return [
          {
            productId,
            qty: clamp(requestedQty, 1, maxQty),
            addedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      }

      // update existing qty
      return prev.map((x) => {
        if (x.productId !== productId) return x;

        const nextQty = clamp(x.qty + requestedQty, 1, maxQty);
        return { ...x, qty: nextQty };
      });
    });
  }, []);

  /**
   * ✅ addItem(productId OR productObject, qty)
   *
   * BU SƏNƏ LAZIMDIR:
   * - ProductCard kimi komponentlər bəzən "id" göndərir
   * - bəzi yerlər product object göndərə bilər
   *
   * addItem bu iki halı da dəstəkləyir və addToCart-a yönləndirir.
   */
  const addItem = useCallback(
    (productIdOrProduct, qty = 1) => {
      const product =
        typeof productIdOrProduct === "object"
          ? productIdOrProduct
          : getProductById(String(productIdOrProduct));

      if (!product) return;
      addToCart(product, qty);
    },
    [addToCart]
  );

  const removeFromCart = useCallback((productId) => {
    const pid = String(productId ?? "");
    if (!pid) return;

    setItems((prev) => prev.filter((x) => x.productId !== pid));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const setQty = useCallback((productId, qty) => {
    const pid = String(productId ?? "");
    if (!pid) return;

    const next = Number(qty);

    setItems((prev) => {
      if (Number.isNaN(next)) return prev;

      // qty <= 0 => remove
      if (next <= 0) return prev.filter((x) => x.productId !== pid);

      // clamp against stock if exists
      const p = getProductById(pid);
      const stock = Number(p?.stock ?? 0);
      const maxQty = stock > 0 ? stock : 999;

      const safeQty = clamp(next, 1, maxQty);

      return prev.map((x) =>
        x.productId === pid ? { ...x, qty: safeQty } : x
      );
    });
  }, []);

  const increaseQty = useCallback((productId) => {
    const pid = String(productId ?? "");
    if (!pid) return;

    setItems((prev) => {
      const p = getProductById(pid);
      const stock = Number(p?.stock ?? 0);
      const maxQty = stock > 0 ? stock : 999;

      return prev.map((x) => {
        if (x.productId !== pid) return x;
        return { ...x, qty: clamp(x.qty + 1, 1, maxQty) };
      });
    });
  }, []);

  const decreaseQty = useCallback((productId) => {
    const pid = String(productId ?? "");
    if (!pid) return;

    setItems((prev) => {
      return prev
        .map((x) => {
          if (x.productId !== pid) return x;
          return { ...x, qty: x.qty - 1 };
        })
        .filter((x) => x.qty > 0);
    });
  }, []);

  const getItemQty = useCallback(
    (productId) => {
      const pid = String(productId ?? "");
      if (!pid) return 0;
      return items.find((x) => x.productId === pid)?.qty ?? 0;
    },
    [items]
  );

  // -------------------------------------------------------
  // Derived (UI ready)
  // -------------------------------------------------------
  const itemsDetailed = useMemo(() => {
    return items
      .map((ci) => {
        const product = getProductById(ci.productId);
        if (!product) return null;

        const price = Number(product.price ?? 0);
        const compareAt = product.compareAtPrice
          ? Number(product.compareAtPrice)
          : null;

        const lineTotal = price * ci.qty;
        const lineCompareAtTotal =
          compareAt && compareAt > price ? compareAt * ci.qty : null;

        return {
          ...ci,
          product,
          lineTotal,
          lineCompareAtTotal,
        };
      })
      .filter(Boolean);
  }, [items]);

  const totalQty = useMemo(() => {
    return items.reduce((sum, x) => sum + (Number(x.qty) || 0), 0);
  }, [items]);

  const uniqueCount = useMemo(() => items.length, [items]);

  const currency = useMemo(() => {
    const first = itemsDetailed[0]?.product?.currency;
    return first || "USD";
  }, [itemsDetailed]);

  const subtotal = useMemo(() => {
    return itemsDetailed.reduce(
      (sum, x) => sum + (Number(x.lineTotal) || 0),
      0
    );
  }, [itemsDetailed]);

  const compareAtSubtotal = useMemo(() => {
    return itemsDetailed.reduce((sum, x) => {
      if (!x.lineCompareAtTotal) return sum;
      return sum + x.lineCompareAtTotal;
    }, 0);
  }, [itemsDetailed]);

  const savings = useMemo(() => {
    const s = compareAtSubtotal - subtotal;
    return s > 0 ? s : 0;
  }, [compareAtSubtotal, subtotal]);

  // -------------------------------------------------------
  // UI: Cart Sidebar open state (GLOBAL)
  // -------------------------------------------------------
  const [isCartOpen, setCartOpen] = useState(false);

  // ✅ useCallback: rerender / dependency stability üçün
  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  // -------------------------------------------------------
  // Context Value
  // -------------------------------------------------------
  const value = useMemo(
    () => ({
      // raw storage array
      items,
      // UI-ready (product objects attached)
      itemsDetailed,

      totalQty,
      uniqueCount,
      currency,
      subtotal,
      compareAtSubtotal,
      savings,

      // ✅ actions
      addToCart,
      addItem,
      removeFromCart,
      clearCart,
      setQty,
      increaseQty,
      decreaseQty,
      getItemQty,

      // ✅ sidebar state
      isCartOpen,
      setCartOpen,
      openCart,
      closeCart,
    }),
    [
      items,
      itemsDetailed,
      totalQty,
      uniqueCount,
      currency,
      subtotal,
      compareAtSubtotal,
      savings,

      addToCart,
      addItem,
      removeFromCart,
      clearCart,
      setQty,
      increaseQty,
      decreaseQty,
      getItemQty,

      // ✅ CRITICAL: bunlar olmasa openCart() UI-ya yansımaz
      isCartOpen,
      openCart,
      closeCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
