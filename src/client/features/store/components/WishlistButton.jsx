// client/features/store/components/WishlistButton.jsx

import React, { memo, useMemo } from "react";
import { Heart } from "lucide-react";

import { useWishlist } from "@/client/features/store/model/WishlistContext";
import { cx } from "@/client/features/store/lib/helpers";

import { Button } from "@/shared/ui/shadcn/button";

const WishlistButton = ({ productId, className = "" }) => {
  const { isInWishlist, toggleWishlist } = useWishlist();

  const active = useMemo(() => isInWishlist(productId), [isInWishlist, productId]);

  const handleToggle = (e) => {
    // ✅ Card click zamanı route açılırsa, bunu bloklayırıq
    // (ProductCard-da Link ola bilər)
    e.preventDefault();
    e.stopPropagation();

    toggleWishlist(productId);
  };

  return (
    <Button
      type="button"
      onClick={handleToggle}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      className={cx(
        "h-10 w-10 p-0 rounded-full",
        "border border-white/10 bg-black/35",
        "backdrop-blur-xl",
        "hover:bg-white/10 hover:border-white/20",
        "shadow-[0_0_18px_rgba(0,0,0,0.35)]",
        "active:scale-95 transition-all duration-200",
        className
      )}
    >
      {/* 
        UX detail: 
        - active olanda heart “filled” kimi görünəcək
        - lucide default-da fill yoxdur, ona görə fill veririk
      */}
      <Heart
        size={18}
        className={cx(
          "transition-all duration-200",
          active ? "text-accent" : "text-white/70"
        )}
        style={{
          fill: active ? "rgba(212,244,88,0.9)" : "transparent",
        }}
      />

      {/* premium glow */}
      {active && (
        <span className="absolute inset-0 rounded-full bg-accent/15 blur-[14px]" />
      )}
    </Button>
  );
};

export default memo(WishlistButton);
