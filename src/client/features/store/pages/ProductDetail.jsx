// client/features/store/pages/ProductDetail.jsx

import React, { useMemo, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Home, Store as StoreIcon } from "lucide-react";

import ProductGallery from "../components/ProductGallery";
import ProductInfo from "../components/ProductInfo";
import ReviewsList from "../components/ReviewsList";

import { getProductBySlug } from "../model/storeService";
import { useCart } from "../model/CartContext";
import { cx } from "../lib/helpers";

// shadcn/ui
import { Button } from "@/shared/ui/shared/button";
import { Separator } from "@/shared/ui/shared/separator";
import { Badge } from "@/shared/ui/shared/badge";

const ProductDetail = () => {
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
              "bg-white border border-gray-200 shadow-xl", // Light
              "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-none" // Dark
            )}
          >
            <h2 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
              Product not found
            </h2>
            <p className="mt-3 text-base text-gray-500 dark:text-white/55">
              This product may have been removed or the link is incorrect.
            </p>

            <Button
              onClick={() => navigate("/store")}
              className={cx(
                "mt-8 h-12 rounded-full px-8",
                "bg-zinc-900 text-white hover:bg-zinc-800", // Light
                "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]", // Dark
                "font-bold active:scale-95 transition-all"
              )}
            >
              Back to Store
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-screen pt-24 pb-20 overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-300">
      
      {/* ================= BACKGROUND EFFECTS (Dark Mode Only) ================= */}
      <div className="pointer-events-none absolute inset-0 hidden dark:block">
        <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-accent/10 blur-[120px]" />
        <div className="absolute top-40 -right-60 h-[500px] w-[500px] rounded-full bg-purple-500/10 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:24px_24px]" />
      </div>

      <div className="container relative z-10 px-4 sm:px-6 lg:px-8">
        
        {/* ================= TOP NAV ================= */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          {/* Back button */}
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className={cx(
              "h-11 rounded-full px-5 w-fit font-medium transition-all",
              // Light
              "bg-white border border-gray-200 text-zinc-700 hover:bg-gray-100 hover:text-black shadow-sm",
              // Dark
              "dark:bg-white/5 dark:border-white/10 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white dark:shadow-none"
            )}
          >
            <ChevronLeft size={18} className="mr-2 text-zinc-900 dark:text-accent" />
            Back
          </Button>

          {/* Breadcrumb */}
          <div
            className={cx(
              "flex items-center gap-2 text-xs sm:text-sm overflow-x-auto",
              "rounded-full px-5 py-2.5",
              // Light
              "bg-white border border-gray-200 shadow-sm text-gray-600",
              // Dark
              "dark:bg-white/5 dark:border-white/10 dark:backdrop-blur-xl dark:text-white/60"
            )}
          >
            <Link
              to="/"
              className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <Home size={15} className="mb-0.5 opacity-70" />
              Home
            </Link>

            <span className="opacity-30">/</span>

            <Link
              to="/store"
              className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <StoreIcon size={15} className="mb-0.5 opacity-70" />
              Store
            </Link>

            <span className="opacity-30">/</span>

            <span className="font-bold text-zinc-900 dark:text-white truncate max-w-[150px] sm:max-w-[300px]">
              {product.title}
            </span>
          </div>
        </div>

        {/* ================= MAIN CONTENT GRID ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          
          {/* LEFT: GALLERY (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <ProductGallery images={product.images} title={product.title} />

            {/* Badges Row (Below Gallery) */}
            <div className="flex flex-wrap items-center gap-2">
              {product.isFeatured && (
                <Badge className="rounded-md bg-zinc-900 text-white dark:bg-white/10 dark:border-white/10 dark:text-white/90 px-3 py-1.5 uppercase text-[10px] tracking-widest shadow-sm">
                  Featured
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

          {/* RIGHT: INFO (5 cols) - Sticky on Desktop */}
          <div className="lg:col-span-5 relative">
            <div className="lg:sticky lg:top-28 space-y-6">
              <ProductInfo product={product} onAddToCart={handleAddToCart} />
            </div>
          </div>
        </div>

        {/* ================= REVIEWS SECTION ================= */}
        <div className="mt-20">
          <Separator className="bg-gray-200 dark:bg-white/10 mb-10" />
          
          {/* ✅ FIXED: Removed 'max-w-4xl mx-auto' to allow full width */}
          <div className="w-full">
            <ReviewsList productId={product.id} />
          </div>
        </div>
        
      </div>
    </section>
  );
};

export default ProductDetail;