import React, { memo, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası
import {
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ShieldCheck,
  X,
} from "lucide-react";

import { useCart } from "@/client/features/store/model/CartContext";
import { cx, formatPrice, normalizeImageUrl } from "@/client/features/store/lib/helpers";

// shadcn/ui
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/shadcn/sheet";
import { ScrollArea } from "@/shared/ui/shadcn/scroll-area";
import { Separator } from "@/shared/ui/shadcn/separator";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Button } from "@/shared/ui/shadcn/button";

const CartSidebar = ({ open = false, onOpenChange = () => {} }) => {
  const { t } = useTranslation(); // ✅ Tərcümə Hook-u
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

  // Header Metadata - Lokallaşdırılmış
  const headerMeta = useMemo(() => {
    if (isEmpty) return t("store.cart.empty_label");
    const itemLabel = totalQty === 1 ? t("store.cart.item") : t("store.cart.items");
    return `${totalQty} ${itemLabel} • ${uniqueCount} ${t("store.cart.products")}`;
  }, [isEmpty, totalQty, uniqueCount, t]);

  const handleGoStore = () => {
    onOpenChange(false);
    navigate("/store");
  };

  const handleCheckout = () => {
    onOpenChange(false);
    navigate("/store/checkout");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cx(
          "w-full sm:max-w-[440px] p-0 overflow-hidden h-dvh flex flex-col transition-colors duration-300",
          "bg-white text-zinc-900 border-l border-gray-200",
          "dark:bg-[#09090b] dark:text-white dark:border-white/10",
          "[&>button.absolute]:!hidden"
        )}
      >
        {/* ================= TOP HEADER ================= */}
        <div className="relative z-10 flex-shrink-0">
          <div className="hidden dark:block pointer-events-none absolute inset-0 opacity-60">
            <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-accent/20 blur-[60px]" />
            <div className="absolute top-0 left-0 h-40 w-40 rounded-full bg-white/5 blur-[55px]" />
          </div>

          <SheetHeader className="relative px-6 pt-6 pb-4 space-y-0">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <SheetTitle className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
                  {t("store.cart.title")}
                </SheetTitle>

                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-white/50">
                  <span>{headerMeta}</span>
                  {!isEmpty && (
                    <Badge className="bg-emerald-100 text-emerald-700 dark:bg-white/5 dark:text-white/70 border-none px-2 py-0.5 h-5 rounded-md shadow-none hover:bg-emerald-100">
                      {t("store.cart.status_active")}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isEmpty && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={clearCart}
                    size="sm"
                    className={cx(
                      "h-8 px-3 text-xs font-bold rounded-full transition-colors",
                      "text-gray-500 hover:text-red-600 hover:bg-red-50",
                      "dark:text-white/60 dark:hover:text-white dark:hover:bg-white/10"
                    )}
                  >
                    <Trash2 size={14} className="mr-1.5" />
                    {t("store.cart.actions.clear")}
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className={cx(
                    "h-8 w-8 rounded-full flex items-center justify-center transition-all active:scale-95",
                    "bg-gray-100 hover:bg-gray-200 text-zinc-900",
                    "dark:bg-white/5 dark:hover:bg-white/10 dark:text-white"
                  )}
                  aria-label="Close cart"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-gray-500 dark:text-white/40 font-medium">
              <ShieldCheck size={14} className="text-zinc-900 dark:text-accent" />
              <span>
                {t("store.cart.secure_checkout")} •{" "}
                <span className="text-zinc-900 dark:text-white/80 font-bold">{t("store.cart.fast_delivery")}</span>
              </span>
            </div>
          </SheetHeader>

          <Separator className="bg-gray-100 dark:bg-white/10" />
        </div>

        {/* ================= CART BODY ================= */}
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden relative">
          <ScrollArea className="flex-1 h-full w-full">
            <div className="px-5 py-4 sm:px-6">
              {isEmpty ? (
                <div className="flex flex-col items-center justify-center text-center py-10 space-y-6">
                  <div className="relative">
                    <div className="hidden dark:block absolute inset-0 rounded-full bg-accent/20 blur-[20px]" />
                    <div className={cx(
                      "relative h-20 w-20 rounded-full flex items-center justify-center shadow-sm",
                      "bg-gray-50 border border-gray-100",
                      "dark:bg-white/5 dark:border-white/10"
                    )}>
                      <ShoppingBag size={32} className="text-gray-400 dark:text-accent" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-black tracking-tight text-zinc-900 dark:text-white">
                      {t("store.cart.empty_title")}
                    </h3>
                    <p className="mt-2 text-sm text-gray-500 dark:text-white/55 max-w-[260px] mx-auto">
                      {t("store.cart.empty_desc")}
                    </p>
                  </div>

                  <Button
                    onClick={handleGoStore}
                    className={cx(
                      "rounded-full px-8 h-12 font-bold transition-all active:scale-95",
                      "bg-zinc-900 text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/10",
                      "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]"
                    )}
                  >
                    {t("store.cart.start_shopping")}
                    <ArrowRight size={16} className="ml-2" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 pb-4">
                  {itemsDetailed.map((item) => {
                    const p = item.product;
                    const img = normalizeImageUrl(p?.images?.[0]);

                    return (
                      <div
                        key={item.productId}
                        className={cx(
                          "relative w-full grid grid-cols-[80px_1fr] gap-4 rounded-2xl p-3 transition-all duration-300",
                          "bg-white border border-gray-100 shadow-sm",
                          "dark:bg-white/[0.03] dark:border-white/10 dark:hover:bg-white/[0.05]"
                        )}
                      >
                        {/* Column 1: Image */}
                        <div className={cx(
                          "relative h-20 w-20 rounded-xl overflow-hidden",
                          "bg-gray-100 dark:bg-white/5 border border-gray-100 dark:border-white/10"
                        )}>
                          <img
                            src={img}
                            alt={p?.title || "Product"}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>

                        {/* Column 2: Info & Controls */}
                        <div className="flex flex-col justify-between min-w-0">
                          
                          {/* Top: Title & Remove */}
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-extrabold text-zinc-900 dark:text-white leading-tight">
                                  {p?.title}
                                </p>
                                <p className="text-[11px] font-medium text-gray-500 dark:text-white/50 truncate mt-1">
                                  {p?.category} • {p?.brand}
                                </p>
                            </div>
                            
                            <button
                                type="button"
                                onClick={() => removeFromCart(item.productId)}
                                className="flex-shrink-0 h-6 w-6 flex items-center justify-center rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 dark:text-white/30 dark:hover:text-red-400 dark:hover:bg-white/5 transition-all -mr-1"
                            >
                                <Trash2 size={14} />
                            </button>
                          </div>

                          {/* Bottom: Price & Quantity */}
                          <div className="flex items-end justify-between gap-2 mt-2">
                             <div className="flex flex-col leading-none">
                                {p?.compareAtPrice && p.compareAtPrice > p.price && (
                                    <span className="text-[10px] text-gray-400 dark:text-white/40 line-through mb-0.5">
                                        {formatPrice(p?.compareAtPrice, currency)}
                                    </span>
                                )}
                                <span className="text-sm font-black text-zinc-900 dark:text-white">
                                  {formatPrice(p?.price, currency)}
                                </span>
                             </div>

                             <div className={cx(
                                "flex-shrink-0 flex items-center gap-1 rounded-lg p-1",
                                "bg-gray-100 dark:bg-white/10"
                             )}>
                                <button
                                  type="button"
                                  onClick={() => decreaseQty(item.productId)}
                                  className="h-6 w-6 rounded-md flex items-center justify-center text-gray-600 bg-white shadow-sm hover:text-black dark:text-white dark:bg-transparent dark:hover:bg-white/10 transition-all"
                                >
                                  <Minus size={12} />
                                </button>

                                <span className="w-6 text-center text-xs font-bold text-zinc-900 dark:text-white tabular-nums">
                                  {item.qty}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => increaseQty(item.productId)}
                                  className="h-6 w-6 rounded-md flex items-center justify-center text-gray-600 bg-white shadow-sm hover:text-black dark:text-white dark:bg-transparent dark:hover:bg-white/10 transition-all"
                                >
                                  <Plus size={12} />
                                </button>
                             </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollArea>

          {/* ================= BOTTOM SUMMARY ================= */}
          {!isEmpty && (
            <div className={cx(
                "flex-shrink-0 border-t p-6 pb-8 space-y-4 z-20 w-full",
                "bg-gray-50/95 border-gray-200 backdrop-blur-md",
                "dark:bg-[#09090b]/95 dark:border-white/10 dark:backdrop-blur-xl"
            )}>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-white/55 font-medium">
                    {t("store.cart.summary.subtotal")}
                  </span>
                  <span className="font-bold text-zinc-900 dark:text-white text-base">
                    {formatPrice(subtotal, currency)}
                  </span>
                </div>

                {savings > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500 dark:text-white/55 font-medium">
                      {t("store.cart.summary.savings")}
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-accent">
                      -{formatPrice(savings, currency)}
                    </span>
                  </div>
                )}
              </div>

              <Button
                onClick={handleCheckout}
                className={cx(
                  "w-full h-14 rounded-xl font-black text-base shadow-lg transition-all active:scale-[0.99]",
                  "bg-zinc-900 text-white hover:bg-zinc-800 shadow-zinc-900/10",
                  "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]"
                )}
              >
                {t("store.cart.summary.checkout_btn")}
                <ArrowRight size={18} className="ml-2" />
              </Button>

              <p className="text-[10px] text-center text-gray-400 dark:text-white/30">
                {t("store.cart.summary.tax_shipping_note")}
              </p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default memo(CartSidebar);