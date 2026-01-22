// client/features/store/components/CartIconButton.jsx

import React, { memo, useMemo, useCallback } from "react";
import { ShoppingCart } from "lucide-react";
import { useCart } from "../model/CartContext";

// UI components
import { Button } from "@/shared/ui/shared/button";
import { cx } from "../lib/helpers";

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
          "relative h-10 w-10 rounded-full p-0",
          "bg-white/5 hover:bg-white/10 border border-white/10",
          "backdrop-blur-xl shadow-[0_0_18px_rgba(255,255,255,0.03)]",
          "transition-all duration-200",
          "hover:shadow-[0_0_25px_rgba(212,244,88,0.12)] hover:border-white/20",
          "active:scale-95"
        )}
      >
        <ShoppingCart className="text-zinc-200" size={18} />

        {/* ✅ Glow dot yalnız badge yoxdursa görünsün (üst-üstə düşməsin) */}
        {!badgeText && (
          <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-accent/20 blur-[6px]" />
        )}
      </Button>

      {/* Badge yalnız totalQty > 0 olanda görünsün */}
      {badgeText && (
        <div
          className={cx(
            "absolute -top-1 -right-1",
            "min-w-[18px] h-[18px] px-1",
            "rounded-full flex items-center justify-center",
            "bg-accent text-black text-[10px] font-black",
            "shadow-[0_0_12px_rgba(212,244,88,0.35)]",
            "border border-black/20",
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
