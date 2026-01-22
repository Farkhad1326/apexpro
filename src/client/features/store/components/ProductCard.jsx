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
        "border border-white/10 bg-white/[0.03]",
        "backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.35)]",
        "transition-transform duration-300 hover:-translate-y-1",
        // ✅ CARD ALWAYS STRETCH
        "flex flex-col h-full"
      )}
    >
      {/* ✅ IMAGE AREA */}
      <Link
        to={`${basePath}/product/${product.slug}`}
        className={cx(
          "relative block w-full",
          // ✅ more stable aspect across breakpoints
          "aspect-[16/12] sm:aspect-[16/11] lg:aspect-[16/10]",
          "bg-black/40 overflow-hidden"
        )}
      >
        {img ? (
          <img
            src={img}
            alt={product?.title || product?.name || "Product"}
            loading="lazy"
            className={cx(
              "h-full w-full object-cover",
              "transition-transform duration-500",
              "group-hover:scale-[1.04]"
            )}
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_top,rgba(212,244,88,0.18),transparent_60%)]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/10" />

        {/* ✅ badges */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2">
          {product?.isNew && (
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-accent text-black shadow-[0_0_18px_rgba(212,244,88,0.2)]">
              New
            </span>
          )}

          {product?.isBestseller && (
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-white/10 border border-white/15 text-white/90">
              Bestseller
            </span>
          )}

          {hasDiscount && discountPct > 0 && (
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-red-500/20 border border-red-500/30 text-red-200">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* ✅ wishlist */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={cx(
            "absolute top-3 right-3 sm:top-4 sm:right-4 z-10",
            // ✅ responsive size
            "h-9 w-9 sm:h-10 sm:w-10 rounded-full",
            "border border-white/10 bg-black/35 backdrop-blur-xl",
            "flex items-center justify-center",
            "transition-all active:scale-95",
            inWish
              ? "text-accent shadow-[0_0_18px_rgba(212,244,88,0.2)]"
              : "text-white/70 hover:text-white"
          )}
          aria-label="Toggle wishlist"
        >
          <Heart size={18} className={inWish ? "fill-accent" : ""} />
        </button>

        {/* ✅ category */}
        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/55">
            {product?.category || "Other"}
          </p>
        </div>
      </Link>

      {/* ✅ CONTENT */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 min-w-0">
        <Link to={`${basePath}/product/${product.slug}`}>
          <h3 className="text-[15px] sm:text-base font-black tracking-tight text-white line-clamp-2 group-hover:text-accent transition-colors">
            {product?.title || product?.name || "Untitled Product"}
          </h3>
        </Link>

        {product?.shortDescription ? (
          <p className="mt-2 text-xs sm:text-sm text-white/45 line-clamp-2">
            {product.shortDescription}
          </p>
        ) : (
          <p className="mt-2 text-xs sm:text-sm text-white/35 line-clamp-2">
            Built for performance — premium ApexPro quality.
          </p>
        )}

        {/* ✅ rating row (wrap safe on small screens) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white/70">
            <div className="flex items-center gap-1">
              <Star size={16} className="text-accent fill-accent" />
              <span className="text-sm font-black">{rating.toFixed(1)}</span>
            </div>
            <span className="text-xs text-white/35">({reviewCount} reviews)</span>
          </div>

          {qtyInCart > 0 && (
            <span className="text-[11px] sm:text-xs font-black text-accent whitespace-nowrap">
              In cart: {qtyInCart}
            </span>
          )}
        </div>

        {/* ✅ BOTTOM BAR ALWAYS STICKS DOWN */}
        <div className="mt-auto pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            {/* price */}
            <div className="min-w-0">
              <p className="text-lg font-black text-white">
                {formatPrice(Number(product?.price || 0), currency)}
              </p>

              {hasDiscount && (
                <p className="text-xs text-white/35 line-through">
                  {formatPrice(oldPrice, currency)}
                </p>
              )}
            </div>

            {/* button */}
            <Button
              type="button"
              onClick={handleAddToCart}
              className={cx(
                // ✅ mobile full width, desktop normal
                "h-11 w-full sm:w-auto",
                "rounded-2xl px-5",
                "bg-accent text-black font-black",
                "hover:bg-[#c9e82e]",
                "shadow-[0_0_18px_rgba(212,244,88,0.20)]",
                "active:scale-95 transition-all",
                "shrink-0"
              )}
            >
              <ShoppingBag size={18} className="mr-2" />
              {qtyInCart > 0 ? "Add more" : "Add"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
