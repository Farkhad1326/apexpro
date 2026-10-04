import React, { useMemo, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Home, Store as StoreIcon } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası

import ProductGallery from "@/client/features/store/components/ProductGallery";
import ProductInfo from "@/client/features/store/components/ProductInfo";
import ReviewsList from "@/client/features/store/components/ReviewsList";

import { getProductBySlug } from "@/client/features/store/services/storeService";
import { useCart } from "@/client/features/store/model/CartContext";
import { cx } from "@/client/features/store/lib/helpers";

// shadcn/ui
import { Button } from "@/shared/ui/shadcn/button";
import { Separator } from "@/shared/ui/shadcn/separator";
import { Badge } from "@/shared/ui/shadcn/badge";

const ProductDetail = () => {
  const { t } = useTranslation(); // ✅ Tərcümə Hook-u
  const { slug } = useParams();
  const navigate = useNavigate();

  // ✅ Cart actions
  const { addItem, openCart } = useCart();

  const product = useMemo(() => getProductBySlug(slug), [slug]);

  const handleAddToCart = useCallback(
    (qty = 1) => {
      if (!product?.id) return;
      addItem(product.id, qty);
      openCart();
    },
    [addItem, openCart, product?.id]
  );

  // --- PRODUCT NOT FOUND STATE ---
  if (!product) {
    return (
      <section className="relative min-h-screen pt-32 pb-16 overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-300">
        <div className="container relative z-10 flex justify-center">
          <div
            className={cx(
              "rounded-3xl p-12 text-center max-w-lg w-full",
              "bg-white border border-gray-200 shadow-xl",
              "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-none"
            )}
          >
            <h2 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
              {t("store.detail.not_found_title")}
            </h2>
            <p className="mt-3 text-base text-gray-500 dark:text-white/55">
              {t("store.detail.not_found_desc")}
            </p>

            <Button
              onClick={() => navigate("/store")}
              className={cx(
                "mt-8 h-12 rounded-full px-8",
                "bg-zinc-900 text-white hover:bg-zinc-800",
                "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]",
                "font-bold active:scale-95 transition-all"
              )}
            >
              {t("store.detail.back_to_store")}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-screen pt-24 pb-20 overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-300">
      
      {/* Background Effects */}
      <div className="pointer-events-none absolute inset-0 hidden dark:block">
        <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-accent/10 blur-[120px]" />
        <div className="absolute top-40 -right-60 h-[500px] w-[500px] rounded-full bg-purple-500/10 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:24px_24px]" />
      </div>

      <div className="container relative z-10 px-4 sm:px-6 lg:px-8">
        
        {/* TOP NAV */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className={cx(
              "h-11 rounded-full px-5 w-fit font-medium transition-all",
              "bg-white border border-gray-200 text-zinc-700 hover:bg-gray-100 hover:text-black shadow-sm",
              "dark:bg-white/5 dark:border-white/10 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white dark:shadow-none"
            )}
          >
            <ChevronLeft size={18} className="mr-2 text-zinc-900 dark:text-accent" />
            {t("store.detail.back_btn")}
          </Button>

          {/* Breadcrumb */}
          <div
            className={cx(
              "flex items-center gap-2 text-xs sm:text-sm overflow-x-auto",
              "rounded-full px-5 py-2.5",
              "bg-white border border-gray-200 shadow-sm text-gray-600",
              "dark:bg-white/5 dark:border-white/10 dark:backdrop-blur-xl dark:text-white/60"
            )}
          >
            <Link
              to="/"
              className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <Home size={15} className="mb-0.5 opacity-70" />
              {t("store.detail.breadcrumb.home")}
            </Link>

            <span className="opacity-30">/</span>

            <Link
              to="/store"
              className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <StoreIcon size={15} className="mb-0.5 opacity-70" />
              {t("store.detail.breadcrumb.store")}
            </Link>

            <span className="opacity-30">/</span>

            <span className="font-bold text-zinc-900 dark:text-white truncate max-w-[150px] sm:max-w-[300px]">
              {product.title}
            </span>
          </div>
        </div>

        {/* MAIN CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* LEFT: GALLERY */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <ProductGallery images={product.images} title={product.title} />

            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-2">
              {product.isFeatured && (
                <Badge className="rounded-md bg-zinc-900 text-white dark:bg-white/10 dark:border-white/10 dark:text-white/90 px-3 py-1.5 uppercase text-[10px] tracking-widest shadow-sm">
                  {t("store.detail.badges.featured")}
                </Badge>
              )}
              {product.badge && (
                <Badge className="rounded-md bg-[#a3d900] text-black font-black px-3 py-1.5 uppercase text-[10px] tracking-widest shadow-[0_0_15px_rgba(163,217,0,0.4)]">
                  {product.badge}
                </Badge>
              )}
              {product.availability && (
                <Badge className="rounded-md bg-gray-100 text-gray-600 dark:bg-black/40 dark:border dark:border-white/10 dark:text-white/60 px-3 py-1.5 uppercase text-[10px] tracking-widest">
                  {product.availability}
                </Badge>
              )}
            </div>
          </div>

          {/* RIGHT: INFO - Sticky on Desktop */}
          <div className="lg:col-span-5 relative">
            <div className="lg:sticky lg:top-28 h-fit space-y-6">
              <ProductInfo product={product} onAddToCart={handleAddToCart} />
            </div>
          </div>
        </div>

        {/* REVIEWS SECTION */}
        <div className="mt-20">
          <Separator className="bg-gray-200 dark:bg-white/10 mb-10" />
          <div className="w-full">
            <ReviewsList productId={product.id} />
          </div>
        </div>
        
      </div>
    </section>
  );
};

export default ProductDetail;