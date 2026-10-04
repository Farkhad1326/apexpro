// client/features/store/components/CartIconButton.jsx

import React, { memo, useMemo, useCallback } from "react";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/client/features/store/model/CartContext";

// UI components
import { Button } from "@/shared/ui/shadcn/button";
import { cx } from "@/client/features/store/lib/helpers";

const CartIconButton = ({ onClick, className = "" }) => {
  const { totalQty, openCart } = useCart();

  // Badge-də 99-dan yuxarıları "99+" kimi göstərmək üçün
  const badgeText = useMemo(() => {
    if (!totalQty || totalQty <= 0) return null;
    return totalQty > 99 ? "99+" : String(totalQty);
  }, [totalQty]);

  /**
   * ✅ QIZIL UX:
   * - Navbar CartIconButton bəzən prop ilə onClick göndərəcək
   * - amma göndərməsə belə, default davranış: openCart()
   */
  const handleClick = useCallback(() => {
    if (typeof onClick === "function") onClick();
    else openCart();
  }, [onClick, openCart]);

  return (
    <div className={cx("relative", className)}>
      <Button
        type="button"
        onClick={handleClick}
        aria-label="Open cart"
        className={cx(
          "relative h-10 w-10 rounded-full p-0 group",
          // Surface & Border (Light + Dark Mode Safe)
          "bg-card/60 hover:bg-muted/60",
          "border border-border/60 hover:border-border/80",
          // Premium Glass Effect
          "backdrop-blur-xl shadow-sm hover:shadow-md",
          // Transitions
          "transition-all duration-200",
          // Interaction
          "active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        )}
      >
        <ShoppingCart 
          size={18} 
          className="text-foreground/70 group-hover:text-foreground transition-colors duration-200" 
        />

        {/* ✅ Glow dot yalnız badge yoxdursa görünsün */}
        {!badgeText && (
          <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_rgba(212,244,88,0.5)]" />
        )}
      </Button>

      {/* Badge yalnız totalQty > 0 olanda görünsün */}
      {badgeText && (
        <div
          className={cx(
            "absolute -top-1 -right-1",
            "min-w-[18px] h-[18px] px-1",
            "rounded-full flex items-center justify-center",
            // Colors (Semantic)
            "bg-accent text-accent-foreground text-[10px] font-black",
            // Border & Shadow for separation
            "border border-background shadow-sm",
            "pointer-events-none" // ✅ click-i buttona buraxır
          )}
        >
          {badgeText}
        </div>
      )}
    </div>
  );
};

export default memo(CartIconButton);