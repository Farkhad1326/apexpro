import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Star } from "lucide-react";

import { useCart } from "../model/CartContext";
import { useWishlist } from "../model/WishlistContext";
import { cx, formatPrice, normalizeImageUrl } from "../lib/helpers";

import { Button } from "@/shared/ui/shared/button";

const ProductCard = ({ product, basePath = "/store" }) => {
  const { addItem, getItemQty, openCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const img = useMemo(() => {
    return normalizeImageUrl(product?.images?.[0] || product?.image);
  }, [product]);

  const inWish = isInWishlist(product?.id);
  const qtyInCart = getItemQty(product?.id);

  const rating = Number(product?.rating ?? 0);
  const reviewCount = Number(product?.reviewCount ?? 0);
  const currency = product?.currency || "USD";

  const oldPrice =
    product?.compareAtPrice != null ? Number(product.compareAtPrice) : null;

  const hasDiscount =
    oldPrice != null &&
    !Number.isNaN(oldPrice) &&
    oldPrice > Number(product?.price || 0);

  const discountPct = hasDiscount
    ? Math.round(((oldPrice - Number(product?.price || 0)) / oldPrice) * 100)
    : 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    addItem(product?.id, 1);
    if (typeof openCart === "function") openCart();
  };

  return (
    <div
      className={cx(
        "group relative rounded-3xl overflow-hidden",
        "flex flex-col h-full",
        
        // ✅ LIGHT MODE STYLING (Premium & Clean)
        "bg-white border border-gray-200",
        "shadow-sm hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)]", // Yumşaq 'lift' effekti

        // ✅ DARK MODE STYLING (Glass & Neon)
        "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl",
        "dark:shadow-[0_0_30px_rgba(0,0,0,0.35)]",
        
        // ✅ Common Transition
        "transition-all duration-300 hover:-translate-y-1"
      )}
    >
      {/* ================= IMAGE AREA ================= */}
      <Link
        to={`${basePath}/product/${product.slug}`}
        className={cx(
          "relative block w-full",
          "aspect-[16/12] sm:aspect-[16/11] lg:aspect-[16/10]",
          "bg-gray-100 dark:bg-black/40 overflow-hidden"
        )}
      >
        {img ? (
          <img
            src={img}
            alt={product?.title || product?.name || "Product"}
            loading="lazy"
            className={cx(
              "h-full w-full object-cover",
              "transition-transform duration-700 ease-in-out",
              "group-hover:scale-105"
            )}
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_top,rgba(212,244,88,0.18),transparent_60%)]" />
        )}

        {/* Gradient Overlay: Şəklin üzərindəki yazılar oxunsun deyə */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 dark:opacity-80" />

        {/* ✅ BADGES */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2">
          {product?.isNew && (
            <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-zinc-900 text-white dark:bg-accent dark:text-black shadow-md">
              New
            </span>
          )}

          {product?.isBestseller && (
            <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-white/90 text-black dark:bg-white/10 dark:text-white backdrop-blur-md">
              Hot
            </span>
          )}

          {hasDiscount && discountPct > 0 && (
            <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-red-600 text-white shadow-md">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* ✅ WISHLIST BUTTON */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={cx(
            "absolute top-3 right-3 sm:top-4 sm:right-4 z-10",
            "h-9 w-9 sm:h-10 sm:w-10 rounded-full",
            "flex items-center justify-center",
            "transition-all active:scale-95 duration-200",
            
            // Light Mode: Clean White Circle
            "bg-white text-zinc-900 shadow-md hover:bg-gray-100",
            
            // Dark Mode: Glass Dark Circle
            "dark:bg-black/40 dark:text-white/80 dark:border dark:border-white/10 dark:backdrop-blur-md dark:hover:text-white",

            inWish && "!text-red-500 !fill-red-500 dark:!text-accent"
          )}
          aria-label="Toggle wishlist"
        >
          <Heart size={18} className={inWish ? "fill-current" : ""} />
        </button>

        {/* Category Label (Image Bottom) */}
        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/80 drop-shadow-md">
            {product?.category || "Gear"}
          </p>
        </div>
      </Link>

      {/* ================= CONTENT AREA ================= */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 min-w-0">
        <Link to={`${basePath}/product/${product.slug}`}>
          {/* Title: Light mode = Dark text, Dark mode = White text */}
          <h3 className="text-[15px] sm:text-base font-black tracking-tight text-zinc-900 dark:text-white line-clamp-2 group-hover:text-zinc-600 dark:group-hover:text-accent transition-colors">
            {product?.title || product?.name || "Untitled Product"}
          </h3>
        </Link>

        {/* Description: Adapted Colors */}
        {product?.shortDescription ? (
          <p className="mt-2 text-xs sm:text-sm text-gray-500 dark:text-white/45 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        ) : (
          <p className="mt-2 text-xs sm:text-sm text-gray-400 dark:text-white/35 line-clamp-2">
            Professional grade equipment for elite performance.
          </p>
        )}

        {/* Rating Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Star size={14} className="text-orange-400 dark:text-accent fill-current" />
              <span className="text-sm font-bold text-zinc-700 dark:text-white">
                {rating.toFixed(1)}
              </span>
            </div>
            <span className="text-xs text-gray-400 dark:text-white/30">
              ({reviewCount})
            </span>
          </div>

          {qtyInCart > 0 && (
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-900 dark:bg-accent/10 dark:text-accent">
              In cart: {qtyInCart}
            </span>
          )}
        </div>

        {/* ================= BOTTOM BAR ================= */}
        <div className="mt-auto pt-5 border-t border-gray-100 dark:border-white/5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Price Area */}
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <p className="text-lg font-black text-zinc-900 dark:text-white">
                  {formatPrice(Number(product?.price || 0), currency)}
                </p>
                {hasDiscount && (
                  <p className="text-xs text-gray-400 dark:text-white/35 line-through decoration-red-500/50">
                    {formatPrice(oldPrice, currency)}
                  </p>
                )}
              </div>
            </div>

            {/* Add Button */}
            <Button
              type="button"
              onClick={handleAddToCart}
              className={cx(
                "h-10 w-full sm:w-auto",
                "rounded-xl px-5",
                "font-bold text-sm transition-all",
                "shadow-sm active:scale-95",
                
                // Light Mode Button: Black background, White text (Nike Style)
                "bg-zinc-900 text-white hover:bg-zinc-800",
                
                // Dark Mode Button: Accent (Neon) background, Black text
                "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_15px_rgba(212,244,88,0.25)]"
              )}
            >
              <ShoppingBag size={16} className="mr-2" />
              {qtyInCart > 0 ? "Add More" : "Add"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;