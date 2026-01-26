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

const ProductInfo = ({ product, onAddToCart }) => {
  const { addToCart, getItemQty } = useCart();

  const [qty, setQty] = useState(1);

  const discount = useMemo(() => {
    if (!product?.compareAtPrice) return 0;
    return calcDiscountPercent(product.price, product.compareAtPrice);
  }, [product?.price, product?.compareAtPrice]);

  const inCartQty = useMemo(() => getItemQty(product?.id), [getItemQty, product?.id]);

  // Rating Logic
  const summary = useMemo(() => getRatingSummary(product?.id), [product?.id]);
  const avg = summary?.average || product?.rating || 0;
  const totalReviews = summary?.total || product?.reviewCount || 0;
  const stars = useMemo(() => getStarsArray(avg), [avg]);

  // Stock Logic
  const stock = Number(product?.stock ?? 0);
  const maxQty = stock > 0 ? stock : 99; // 999 çoxdur, 99 realistikdir
  const canBuy = stock > 0 || product?.availability === "in_stock";

  const increase = () => setQty((x) => clamp(x + 1, 1, maxQty));
  const decrease = () => setQty((x) => clamp(x - 1, 1, maxQty));

  const handleAdd = () => {
    // 1. Context-ə əlavə et
    addToCart(product, clamp(qty, 1, maxQty));
    
    // 2. Parent-ə xəbər ver (Cart Sidebar açılsın)
    if (onAddToCart) onAddToCart(qty);

    // 3. Reset qty
    setQty(1);
  };

  return (
    <div
      className={cx(
        "rounded-3xl p-6 sm:p-8 transition-colors duration-300",
        // Light Mode: Clean White Box with Shadow
        "bg-white border border-gray-200 shadow-sm",
        // Dark Mode: Glassmorphism
        "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_35px_rgba(0,0,0,0.45)]"
      )}
    >
      {/* ================= HEADER META ================= */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-white/45">
            {product?.category} • {product?.brand}
          </p>

          <h1 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-zinc-900 dark:text-white leading-[1.1]">
            {product?.title}
          </h1>

          {/* Rating */}
          <div className="mt-4 flex items-center gap-2">
            <div className="flex items-center gap-1">
              {Array.from({ length: stars.full }).map((_, i) => (
                <Star
                  key={`full-${i}`}
                  size={16}
                  className="text-orange-400 dark:text-accent fill-current"
                />
              ))}

              {stars.half === 1 && (
                <StarHalf
                  size={16}
                  className="text-orange-400 dark:text-accent fill-current"
                />
              )}
              
              {Array.from({ length: stars.empty }).map((_, i) => (
                <Star 
                  key={`empty-${i}`} 
                  size={16} 
                  className="text-gray-300 dark:text-white/20" 
                />
              ))}
            </div>

            <span className="text-sm font-bold text-zinc-700 dark:text-white/70">
              {Number(avg || 0).toFixed(1)}
            </span>
            <span className="text-sm text-gray-400 dark:text-white/35">
              ({totalReviews} reviews)
            </span>
          </div>
        </div>

        {/* Wishlist Button (Wraps component for positioning) */}
        <div className="text-gray-400 dark:text-white/50">
           <WishlistButton productId={product?.id} />
        </div>
      </div>

      <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

      {/* ================= PRICING & STOCK ================= */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-4xl font-black text-zinc-900 dark:text-white">
              {formatPrice(product?.price, product?.currency)}
            </span>

            {product?.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-lg text-gray-400 dark:text-white/35 line-through decoration-red-500/50">
                {formatPrice(product?.compareAtPrice, product?.currency)}
              </span>
            )}
          </div>

          {discount > 0 && (
            <div className="mt-2">
              <Badge className="rounded-md bg-red-100 text-red-600 border border-red-200 dark:bg-accent dark:text-black dark:border-transparent font-bold px-2.5 py-0.5 shadow-sm">
                Save {discount}%
              </Badge>
            </div>
          )}
        </div>

        {/* Stock Status */}
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-white/45">
            Availability
          </p>

          <p className={cx(
            "mt-1 text-sm font-bold", 
            canBuy 
              ? "text-emerald-600 dark:text-white" 
              : "text-red-500"
          )}>
            {canBuy ? "In Stock" : "Out of Stock"}
          </p>

          {stock > 0 && stock < 10 && (
             <p className="text-[10px] text-orange-500 mt-1 font-medium animate-pulse">
               Only {stock} left!
             </p>
          )}
        </div>
      </div>

      {/* Description Snippet */}
      {product?.shortDescription && (
        <p className="mt-5 text-sm text-gray-600 dark:text-white/55 leading-relaxed">
          {product.shortDescription}
        </p>
      )}

      <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

      {/* ================= ACTIONS ================= */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Quantity Selector */}
        <div
          className={cx(
            "flex items-center justify-between gap-2",
            "rounded-xl px-3 py-1",
            "border transition-colors w-full sm:w-[160px] h-14",
            // Light
            "bg-gray-50 border-gray-200",
            // Dark
            "dark:bg-black/30 dark:border-white/10"
          )}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={decrease}
            disabled={qty <= 1}
            className="h-9 w-9 p-0 rounded-full text-zinc-500 hover:text-zinc-900 hover:bg-white dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10"
          >
            <Minus size={18} />
          </Button>

          <div className="text-center">
            <span className="block text-[10px] font-bold uppercase text-gray-400 dark:text-white/40">Qty</span>
            <span className="block text-lg font-black text-zinc-900 dark:text-white leading-none">{qty}</span>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={increase}
            disabled={qty >= maxQty}
            className="h-9 w-9 p-0 rounded-full text-zinc-500 hover:text-zinc-900 hover:bg-white dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10"
          >
            <Plus size={18} />
          </Button>
        </div>

        {/* Add to Cart Button */}
        <Button
          type="button"
          onClick={handleAdd}
          disabled={!canBuy}
          className={cx(
            "flex-1 h-14 rounded-xl font-black text-base tracking-wide transition-all active:scale-[0.98]",
            // Light: Solid Black Button (Nike Style)
            "bg-zinc-900 text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/20",
            // Dark: Neon Button (Gymshark Style)
            "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_25px_rgba(212,244,88,0.25)]",
            !canBuy ? "opacity-50 cursor-not-allowed shadow-none" : ""
          )}
        >
          {canBuy ? (
            <>
               Add to Cart
               {inCartQty > 0 && (
                  <span className="ml-2 bg-white/20 px-2 py-0.5 rounded text-[10px]">
                    ({inCartQty} in cart)
                  </span>
               )}
            </>
          ) : (
            "Sold Out"
          )}
        </Button>
      </div>

      {/* ================= TRUST BADGES ================= */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Secure Checkout */}
        <div className={cx(
          "flex items-center gap-3 p-4 rounded-xl border transition-colors",
          "bg-gray-50 border-gray-100", // Light
          "dark:bg-black/30 dark:border-white/5" // Dark
        )}>
          <div className="h-10 w-10 rounded-full bg-white dark:bg-white/5 flex items-center justify-center shadow-sm">
            <ShieldCheck size={20} className="text-zinc-900 dark:text-accent" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">Secure Payment</p>
            <p className="text-[11px] text-gray-500 dark:text-white/40">Encrypted transaction</p>
          </div>
        </div>

        {/* Fast Delivery */}
        <div className={cx(
          "flex items-center gap-3 p-4 rounded-xl border transition-colors",
          "bg-gray-50 border-gray-100", // Light
          "dark:bg-black/30 dark:border-white/5" // Dark
        )}>
          <div className="h-10 w-10 rounded-full bg-white dark:bg-white/5 flex items-center justify-center shadow-sm">
             <Truck size={20} className="text-zinc-900 dark:text-accent" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">Fast Shipping</p>
            <p className="text-[11px] text-gray-500 dark:text-white/40">Dispatch in 24h</p>
          </div>
        </div>
      </div>

      {/* ================= TAGS & FULL DESC ================= */}
      {Array.isArray(product?.tags) && product.tags.length > 0 && (
        <div className="mt-8">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-white/45 mb-3">
            Tags
          </p>
          <div className="flex flex-wrap gap-2">
            {product.tags.map((t) => (
              <Badge
                key={t}
                className={cx(
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  "bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200", // Light
                  "dark:bg-white/5 dark:text-white/70 dark:border-white/10 dark:hover:bg-white/10" // Dark
                )}
              >
                #{t}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {product?.fullDescription && (
        <div className="mt-8">
          <Separator className="mb-6 bg-gray-100 dark:bg-white/10" />
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-white/45 mb-3">
            Product Details
          </p>
          <div className="text-sm text-gray-600 dark:text-white/60 leading-relaxed whitespace-pre-line">
            {product.fullDescription}
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(ProductInfo);