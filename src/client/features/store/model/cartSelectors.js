// client/features/store/model/cartSelectors.js

/**
 * Cart selectors — pure helper functions
 * Burada heç bir React yoxdur, yalnız hesablamalar var.
 *
 * Bu faylın məqsədi:
 * - CartContext içində logikanı təmiz saxlamaq
 * - subtotal, totalQty, savings kimi şeyləri 1 yerdə hesablamaq
 */

// Cart items map və ya array ola bilər, normalize edirik:
const normalizeItems = (cartItems) => {
  if (!cartItems) return [];

  // ✅ Case 1: array
  if (Array.isArray(cartItems)) return cartItems;

  // ✅ Case 2: object map { "P0001": { qty: 2 }, ... }
  if (typeof cartItems === "object") {
    return Object.entries(cartItems).map(([productId, value]) => ({
      productId,
      qty: Number(value?.qty || 0),
    }));
  }

  return [];
};

export const selectCartTotalQty = (cartItems) => {
  const items = normalizeItems(cartItems);
  return items.reduce((sum, it) => sum + Number(it.qty || 0), 0);
};

export const selectCartItemQty = (cartItems, productId) => {
  const pid = String(productId ?? "");
  if (!pid) return 0;

  const items = normalizeItems(cartItems);
  const found = items.find((x) => String(x.productId) === pid);
  return Number(found?.qty || 0);
};

/**
 * ✅ Detailed items builder
 * productsById:
 * {
 *   P0001: { id:"P0001", price: 20, compareAtPrice: 30, ... },
 * }
 */
export const selectCartDetailedItems = (cartItems, productsById = {}) => {
  const items = normalizeItems(cartItems);

  return items
    .map((it) => {
      const product = productsById?.[it.productId] || null;

      const price = Number(product?.price || 0);
      const compareAt = Number(product?.compareAtPrice || 0);

      const qty = Number(it.qty || 0);

      const lineTotal = Number((price * qty).toFixed(2));

      // savings yalnız compareAtPrice varsa
      const lineSavings =
        compareAt > price ? Number(((compareAt - price) * qty).toFixed(2)) : 0;

      return {
        productId: it.productId,
        qty,
        product,
        lineTotal,
        lineSavings,
      };
    })
    .filter((x) => x.qty > 0);
};

export const selectCartSubtotal = (detailedItems = []) => {
  return Number(
    detailedItems.reduce((sum, it) => sum + Number(it.lineTotal || 0), 0).toFixed(2)
  );
};

export const selectCartSavings = (detailedItems = []) => {
  return Number(
    detailedItems
      .reduce((sum, it) => sum + Number(it.lineSavings || 0), 0)
      .toFixed(2)
  );
};
