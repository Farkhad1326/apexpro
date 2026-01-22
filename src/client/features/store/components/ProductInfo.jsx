// client/features/store/components/ProductInfo.jsx

import React, { memo, useMemo, useState } from "react";
import { Star, StarHalf, ShieldCheck, Truck, Minus, Plus } from "lucide-react";

import WishlistButton from "./WishlistButton";

import { useCart } from "../model/CartContext";
import { getRatingSummary } from "../model/storeService";

import {
  cx,
  calcDiscountPercent,
  formatPrice,
  getStarsArray,
  clamp,
} from "../lib/helpers";

// shadcn/ui
import { Badge } from "@/shared/ui/shared/badge";
import { Button } from "@/shared/ui/shared/button";
import { Separator } from "@/shared/ui/shared/separator";

const ProductInfo = ({ product }) => {
  const { addToCart, getItemQty } = useCart();

  const [qty, setQty] = useState(1);

  const discount = useMemo(() => {
    if (!product?.compareAtPrice) return 0;
    return calcDiscountPercent(product.price, product.compareAtPrice);
  }, [product?.price, product?.compareAtPrice]);

  const inCartQty = useMemo(() => getItemQty(product?.id), [getItemQty, product?.id]);

  // rating summary (reviews distribution lazım olmasa da avg + total çox vacibdir)
  const summary = useMemo(() => getRatingSummary(product?.id), [product?.id]);
  const avg = summary?.average || product?.rating || 0;
  const totalReviews = summary?.total || product?.reviewCount || 0;

  const stars = useMemo(() => getStarsArray(avg), [avg]);

  // Stock logic
  const stock = Number(product?.stock ?? 0);
  const maxQty = stock > 0 ? stock : 999;

  const canBuy = stock > 0 || product?.availability === "in_stock";

  const increase = () => setQty((x) => clamp(x + 1, 1, maxQty));
  const decrease = () => setQty((x) => clamp(x - 1, 1, maxQty));

  const handleAdd = () => {
    /**
     * ✅ Qəliz hissə:
     * Qty selector product stock-dan yuxarı çıxmasın deyə maxQty clamp edirik.
     * CartContext özü də clamp edir, amma burada UX üçün də edirik.
     */
    addToCart(product, clamp(qty, 1, maxQty));
    setQty(1);
  };

  return (
    <div
      className={cx(
        "rounded-3xl p-5 sm:p-6",
        "border border-white/10 bg-white/[0.03]",
        "backdrop-blur-xl",
        "shadow-[0_0_35px_rgba(0,0,0,0.45)]"
      )}
    >
      {/* Top meta */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-widest text-white/45">
            {product?.category} • {product?.brand}
          </p>

          <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tighter text-white">
            {product?.title}
          </h1>

          {/* rating */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex items-center gap-1">
              {Array.from({ length: stars.full }).map((_, i) => (
                <Star
                  key={`full-${i}`}
                  size={16}
                  className="text-accent"
                  style={{ fill: "rgba(212,244,88,0.9)" }}
                />
              ))}
              {stars.half === 1 && (
                <StarHalf
                  size={16}
                  className="text-accent"
                  style={{ fill: "rgba(212,244,88,0.9)" }}
                />
              )}
              {Array.from({ length: stars.empty }).map((_, i) => (
                <Star key={`empty-${i}`} size={16} className="text-white/20" />
              ))}
            </div>

            <span className="text-sm font-black text-white/70">
              {Number(avg || 0).toFixed(1)}
            </span>
            <span className="text-sm text-white/35">
              ({totalReviews} reviews)
            </span>
          </div>
        </div>

        {/* Wishlist */}
        <WishlistButton productId={product?.id} />
      </div>

      <Separator className="my-5 bg-white/10" />

      {/* Pricing */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="flex items-end gap-3">
            <span className="text-3xl font-black text-white">
              {formatPrice(product?.price, product?.currency)}
            </span>

            {product?.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-sm text-white/35 line-through pb-1">
                {formatPrice(product?.compareAtPrice, product?.currency)}
              </span>
            )}
          </div>

          {discount > 0 && (
            <div className="mt-2">
              <Badge className="rounded-full bg-accent text-black font-black px-3 py-1 shadow-[0_0_18px_rgba(212,244,88,0.25)]">
                Save {discount}%
              </Badge>
            </div>
          )}
        </div>

        {/* Stock */}
        <div className="text-right">
          <p className="text-xs font-black uppercase tracking-widest text-white/45">
            Availability
          </p>

          <p className={cx("mt-1 text-sm font-black", canBuy ? "text-white" : "text-red-300")}>
            {canBuy ? "In Stock" : "Out of Stock"}
          </p>

          {stock > 0 && (
            <p className="text-xs text-white/35 mt-1">
              {stock} left
            </p>
          )}
        </div>
      </div>

      {/* Short description */}
      {product?.shortDescription && (
        <p className="mt-4 text-sm text-white/55 leading-relaxed">
          {product.shortDescription}
        </p>
      )}

      <Separator className="my-5 bg-white/10" />

      {/* Qty + Add */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        {/* Qty selector */}
        <div
          className={cx(
            "flex items-center justify-between gap-2",
            "rounded-2xl px-2 py-2",
            "bg-black/30 border border-white/10",
            "w-full sm:w-[180px]"
          )}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={decrease}
            className={cx(
              "h-10 w-10 p-0 rounded-full",
              "text-white/70 hover:text-white",
              "hover:bg-white/5"
            )}
            aria-label="Decrease qty"
          >
            <Minus size={18} />
          </Button>

          <div className="text-center">
            <p className="text-xs text-white/45 font-bold uppercase tracking-widest">
              Qty
            </p>
            <p className="text-lg font-black text-white">{qty}</p>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={increase}
            className={cx(
              "h-10 w-10 p-0 rounded-full",
              "text-white/70 hover:text-white",
              "hover:bg-white/5"
            )}
            aria-label="Increase qty"
          >
            <Plus size={18} />
          </Button>
        </div>

        {/* Add to cart CTA */}
        <Button
          type="button"
          onClick={handleAdd}
          disabled={!canBuy}
          className={cx(
            "w-full h-12 rounded-2xl",
            "bg-accent text-black font-black",
            "hover:bg-[#c9e82e]",
            "shadow-[0_0_22px_rgba(212,244,88,0.22)]",
            "active:scale-[0.99] transition-all",
            !canBuy ? "opacity-60 pointer-events-none" : ""
          )}
        >
          Add to Cart
          {inCartQty > 0 && (
            <span className="ml-2 rounded-full bg-black/20 px-3 py-1 text-xs font-black">
              In cart: {inCartQty}
            </span>
          )}
        </Button>
      </div>

      {/* Trust + delivery */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-accent" />
            <p className="text-sm font-black">Secure checkout</p>
          </div>
          <p className="mt-1 text-xs text-white/45">
            Fast payment + protected orders.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="flex items-center gap-2">
            <Truck size={18} className="text-accent" />
            <p className="text-sm font-black">Fast delivery</p>
          </div>
          <p className="mt-1 text-xs text-white/45">
            Ships in 24–48 hours (mock).
          </p>
        </div>
      </div>

      {/* Tags */}
      {Array.isArray(product?.tags) && product.tags.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-black uppercase tracking-widest text-white/45">
            Tags
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.tags.map((t) => (
              <Badge
                key={t}
                className="rounded-full bg-white/5 border border-white/10 text-white/70 px-3 py-1"
              >
                {t}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Full description */}
      {product?.fullDescription && (
        <div className="mt-6">
          <Separator className="mb-4 bg-white/10" />
          <p className="text-xs font-black uppercase tracking-widest text-white/45">
            About this product
          </p>
          <p className="mt-2 text-sm text-white/55 leading-relaxed whitespace-pre-line">
            {product.fullDescription}
          </p>
        </div>
      )}
    </div>
  );
};

export default memo(ProductInfo);
