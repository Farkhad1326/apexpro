import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { readStorage, writeStorage } from "@/client/features/store/lib/helpers";
import { getProductById } from "@/client/features/store/services/storeService";

const WishlistContext = createContext(null);

const LS_WISHLIST_KEY = "apexpro.store.wishlist.v1";

const normalizeId = (id) => {
  const v = String(id ?? "").trim();
  return v ? v : null;
};

const readInitialWishlist = () => {
  const stored = readStorage(LS_WISHLIST_KEY, []);
  if (!Array.isArray(stored)) return [];
  return stored.map(normalizeId).filter(Boolean);
};

export const WishlistProvider = ({ children }) => {
  const [ids, setIds] = useState(() => readInitialWishlist());

  // persist
  useEffect(() => {
    writeStorage(LS_WISHLIST_KEY, ids);
  }, [ids]);

  const isInWishlist = useCallback(
    (productId) => {
      const pid = normalizeId(productId);
      if (!pid) return false;
      return ids.includes(pid);
    },
    [ids]
  );

  const addToWishlist = useCallback((productId) => {
    const pid = normalizeId(productId);
    if (!pid) return;

    setIds((prev) => {
      if (prev.includes(pid)) return prev;
      return [pid, ...prev];
    });
  }, []);

  const removeFromWishlist = useCallback((productId) => {
    const pid = normalizeId(productId);
    if (!pid) return;

    setIds((prev) => prev.filter((x) => x !== pid));
  }, []);

  /**
   * ✅ toggleWishlist həm product object, həm productId qəbul edir
   */
  const toggleWishlist = useCallback(
    (productOrId) => {
      const pid = normalizeId(
        typeof productOrId === "object" ? productOrId?.id : productOrId
      );
      if (!pid) return;

      setIds((prev) => {
        if (prev.includes(pid)) return prev.filter((x) => x !== pid);
        return [pid, ...prev];
      });
    },
    []
  );

  // (optional) gələcəkdə Wishlist page üçün
  const itemsDetailed = useMemo(() => {
    return ids
      .map((id) => getProductById(id))
      .filter(Boolean);
  }, [ids]);

  const count = useMemo(() => ids.length, [ids]);

  const value = useMemo(
    () => ({
      ids,
      count,
      itemsDetailed,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
    }),
    [
      ids,
      count,
      itemsDetailed,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return ctx;
};
