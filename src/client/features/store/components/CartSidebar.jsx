// client/features/store/components/CartSidebar.jsx

import React, { memo, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ShieldCheck,
  X, // ✅ əlavə etdik
} from "lucide-react";

import { useCart } from "../model/CartContext";
import { cx, formatPrice, normalizeImageUrl } from "../lib/helpers";

// shadcn/ui (səndə hazırdır)
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/shared/sheet";
import { ScrollArea } from "@/shared/ui/shared/scroll-area";
import { Separator } from "@/shared/ui/shared/separator";
import { Badge } from "@/shared/ui/shared/badge";
import { Button } from "@/shared/ui/shared/button";

const CartSidebar = ({ open = false, onOpenChange = () => {} }) => {
  const navigate = useNavigate();

  const {
    itemsDetailed,
    totalQty,
    uniqueCount,
    currency,
    subtotal,
    savings,
    increaseQty,
    decreaseQty,
    removeFromCart,
    clearCart,
  } = useCart();

  const isEmpty = totalQty <= 0;

  // UX detail: "x items" yazısı üçün
  const headerMeta = useMemo(() => {
    if (isEmpty) return "Empty";
    const a = totalQty === 1 ? "item" : "items";
    return `${totalQty} ${a} • ${uniqueCount} products`;
  }, [isEmpty, totalQty, uniqueCount]);

  const handleGoStore = () => {
    onOpenChange(false);
    navigate("/store");
  };

  const handleCheckout = () => {
    // ProtectedRoute checkout-u qoruyur
    onOpenChange(false);
    navigate("/store/checkout");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cx(
          "w-full sm:max-w-[430px]",
          "bg-[#08080c] text-white border-l border-white/10",
          "p-0 overflow-hidden",
           "h-dvh flex flex-col",
          /**
           * ✅ QIZIL FIX:
           * shadcn SheetContent default olaraq öz Close (X) buttonunu inject edir.
           * O button sağ yuxarıda absolute olur və bizim "Clear" ilə üst-üstə düşür.
           * Ona görə onu gizlədirik və öz Close düyməmizi header-də idarə edirik.
           */
          "[&>button:last-child]:hidden"
        )}
      >
        {/* ================= TOP HEADER ================= */}
        <div className="relative">
          {/* Soft gradient glow background */}
          <div className="pointer-events-none absolute inset-0 opacity-60">
            <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-accent/20 blur-[60px]" />
            <div className="absolute top-0 left-0 h-40 w-40 rounded-full bg-white/5 blur-[55px]" />
          </div>

          <SheetHeader className="relative px-6 pt-6 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <SheetTitle className="text-xl font-black tracking-tight">
                  Your Cart
                </SheetTitle>

                <div className="flex items-center gap-2 text-xs text-white/50">
                  <span className="font-semibold">{headerMeta}</span>
                  {!isEmpty && (
                    <Badge className="bg-white/5 text-white/70 border border-white/10">
                      Live
                    </Badge>
                  )}
                </div>
              </div>

              {/* ✅ ACTIONS: Clear + Close (artıq overlap yoxdu) */}
              <div className="flex items-center gap-2">
                {!isEmpty && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={clearCart}
                    className={cx(
                      "h-9 rounded-full px-3",
                      "text-white/60 hover:text-white",
                      "hover:bg-white/5 border border-white/10"
                    )}
                  >
                    <Trash2 size={16} className="mr-2" />
                    Clear
                  </Button>
                )}

                {/* ✅ Close X - 100% işləyəcək */}
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className={cx(
                    "h-9 w-9 rounded-full",
                    "border border-white/10 bg-white/5 hover:bg-white/10",
                    "flex items-center justify-center",
                    "transition-all active:scale-95"
                  )}
                  aria-label="Close cart"
                >
                  <X size={18} className="text-white/70" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-white/60">
              <ShieldCheck size={16} className="text-accent" />
              <span>
                Secure checkout •{" "}
                <span className="text-white/80">Fast delivery</span>
              </span>
            </div>
          </SheetHeader>

          <Separator className="bg-white/10" />
        </div>

        {/* ================= CART BODY ================= */}
        <div className="flex h-full flex-col">
          {/* Items Scroll */}
          <ScrollArea className="flex-1 px-6 py-4">
            {isEmpty ? (
              <div className="flex h-full flex-col items-center justify-center text-center py-16">
                <div className="relative mb-5">
                  <div className="absolute inset-0 rounded-full bg-accent/20 blur-[18px]" />
                  <div className="relative h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                    <ShoppingBag size={26} className="text-accent" />
                  </div>
                </div>

                <h3 className="text-lg font-black tracking-tight">
                  Your cart is empty
                </h3>
                <p className="mt-2 text-sm text-white/55 max-w-[260px]">
                  Add premium products to unlock your performance stack.
                </p>

                <Button
                  onClick={handleGoStore}
                  className={cx(
                    "mt-6 rounded-full px-6",
                    "bg-accent text-black font-black",
                    "hover:bg-[#c9e82e]",
                    "shadow-[0_0_20px_rgba(212,244,88,0.25)]",
                    "active:scale-95 transition-all"
                  )}
                >
                  Browse Store
                  <ArrowRight size={16} className="ml-2" />
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {itemsDetailed.map((item) => {
                  const p = item.product;
                  const img = normalizeImageUrl(p?.images?.[0]);

                  return (
                    <div
                      key={item.productId}
                      className={cx(
                        "group rounded-2xl p-3",
                        "bg-white/[0.03] border border-white/10",
                        "hover:bg-white/[0.05] hover:border-white/20",
                        "transition-all"
                      )}
                    >
                      <div className="flex gap-3">
                        {/* Image */}
                        <div className="relative h-16 w-16 rounded-xl overflow-hidden border border-white/10 bg-white/5 flex-shrink-0">
                          <img
                            src={img}
                            alt={p?.title || "Product"}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                          {/* small glow */}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/10" />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold tracking-tight">
                                {p?.title}
                              </p>
                              <p className="mt-0.5 text-xs text-white/50 truncate">
                                {p?.category} • {p?.brand}
                              </p>
                            </div>

                            {/* Remove */}
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => removeFromCart(item.productId)}
                              className={cx(
                                "h-8 w-8 p-0 rounded-full",
                                "text-white/45 hover:text-white",
                                "hover:bg-white/5"
                              )}
                              aria-label="Remove item"
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>

                          {/* Price row */}
                          <div className="mt-2 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black text-white">
                                {formatPrice(p?.price, currency)}
                              </span>

                              {/* compareAt / discount look */}
                              {p?.compareAtPrice &&
                                p.compareAtPrice > p.price && (
                                  <span className="text-xs text-white/35 line-through">
                                    {formatPrice(p?.compareAtPrice, currency)}
                                  </span>
                                )}
                            </div>

                            {/* Qty Controller */}
                            <div
                              className={cx(
                                "flex items-center gap-1 rounded-full",
                                "bg-black/30 border border-white/10",
                                "px-1 py-1"
                              )}
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => decreaseQty(item.productId)}
                                className={cx(
                                  "h-8 w-8 p-0 rounded-full",
                                  "text-white/70 hover:text-white",
                                  "hover:bg-white/5"
                                )}
                                aria-label="Decrease quantity"
                              >
                                <Minus size={16} />
                              </Button>

                              <span className="w-8 text-center text-sm font-black text-white">
                                {item.qty}
                              </span>

                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => increaseQty(item.productId)}
                                className={cx(
                                  "h-8 w-8 p-0 rounded-full",
                                  "text-white/70 hover:text-white",
                                  "hover:bg-white/5"
                                )}
                                aria-label="Increase quantity"
                              >
                                <Plus size={16} />
                              </Button>
                            </div>
                          </div>

                          {/* Line total */}
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-white/40">Line total</span>
                            <span className="font-extrabold text-white/80">
                              {formatPrice(item.lineTotal, currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* ================= BOTTOM SUMMARY ================= */}
          {!isEmpty && (
            <div className="border-t border-white/10 bg-black/20 backdrop-blur-xl">
              <div className="px-6 py-4 space-y-3">
                {/* subtotal */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/55">Subtotal</span>
                  <span className="text-sm font-black text-white">
                    {formatPrice(subtotal, currency)}
                  </span>
                </div>

                {/* savings */}
                {savings > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-white/55">You save</span>
                    <span className="text-sm font-black text-accent">
                      -{formatPrice(savings, currency)}
                    </span>
                  </div>
                )}

                <Separator className="bg-white/10" />

                {/* Checkout CTA */}
                <Button
                  onClick={handleCheckout}
                  className={cx(
                    "w-full h-12 rounded-2xl",
                    "bg-accent text-black font-black",
                    "hover:bg-[#c9e82e]",
                    "shadow-[0_0_22px_rgba(212,244,88,0.22)]",
                    "active:scale-[0.99] transition-all"
                  )}
                >
                  Checkout
                  <ArrowRight size={18} className="ml-2" />
                </Button>

                <p className="text-[11px] leading-relaxed text-white/35 text-center">
                  Taxes & shipping calculated at checkout.
                </p>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default memo(CartSidebar);
