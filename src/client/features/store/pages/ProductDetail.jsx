// client/features/store/pages/ProductDetail.jsx

import React, { useMemo, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Home, Store as StoreIcon } from "lucide-react";

import ProductGallery from "../components/ProductGallery";
import ProductInfo from "../components/ProductInfo";
import ReviewsList from "../components/ReviewsList";

import { getProductBySlug } from "../model/storeService";
import { useCart } from "../model/CartContext"; // ✅ əlavə etdik
import { cx } from "../lib/helpers";

// shadcn/ui
import { Button } from "@/shared/ui/shared/button";
import { Separator } from "@/shared/ui/shared/separator";
import { Badge } from "@/shared/ui/shared/badge";

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  // ✅ Cart actions (Add edəndə sidebar avtomatik açılacaq)
  const { addItem, openCart } = useCart();

  /**
   * ✅ Qəliz hissə:
   * Product məlumatı slug-a görə gəlir.
   * useMemo: re-render zamanı lazımsız lookup olmasın.
   */
  const product = useMemo(() => getProductBySlug(slug), [slug]);

  /**
   * ✅ QIZIL UX:
   * ProductDetail-də Add basılan kimi:
   * 1) səbətə əlavə et
   * 2) sağda cart sidebar avtomatik açılsın
   *
   * Bu funksiya ProductInfo-ya prop kimi ötürüləcək.
   */
  const handleAddToCart = useCallback(
    (qty = 1) => {
      if (!product?.id) return;
      addItem(product.id, qty);
      openCart();
    },
    [addItem, openCart, product?.id]
  );

  if (!product) {
    return (
      <section className="relative min-h-screen pt-28 pb-16 text-white overflow-hidden">
        {/* Background */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-accent/15 blur-[90px]" />
          <div className="absolute top-20 -right-52 h-[520px] w-[520px] rounded-full bg-white/5 blur-[110px]" />
          <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
        </div>

        <div className="container relative z-10">
          <div
            className={cx(
              "rounded-3xl p-10 text-center",
              "border border-white/10 bg-white/[0.03]",
              "backdrop-blur-xl"
            )}
          >
            <h2 className="text-2xl font-black tracking-tight">
              Product not found
            </h2>
            <p className="mt-2 text-sm text-white/55">
              This product may have been removed or the link is incorrect.
            </p>

            <Button
              onClick={() => navigate("/store")}
              className={cx(
                "mt-6 rounded-full px-6",
                "bg-accent text-black font-black",
                "hover:bg-[#c9e82e]",
                "shadow-[0_0_20px_rgba(212,244,88,0.25)]",
                "active:scale-95 transition-all"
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
    <section className="relative min-h-screen pt-28 pb-16 text-white overflow-hidden">
      {/* ================= BACKGROUND ================= */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-accent/15 blur-[90px]" />
        <div className="absolute top-20 -right-52 h-[520px] w-[520px] rounded-full bg-white/5 blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
      </div>

      <div className="container relative z-10">
        {/* ================= TOP NAV ================= */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Back button */}
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className={cx(
              "h-11 rounded-full px-4 w-fit",
              "bg-white/5 hover:bg-white/10",
              "border border-white/10",
              "text-white/80 hover:text-white",
              "active:scale-95 transition-all"
            )}
          >
            <ChevronLeft size={18} className="mr-1 text-accent" />
            Back
          </Button>

          {/* Breadcrumb */}
          <div
            className={cx(
              "flex items-center gap-2 text-xs sm:text-sm",
              "rounded-full border border-white/10 bg-white/5",
              "px-4 py-2 backdrop-blur-xl"
            )}
          >
            <Link
              to="/"
              className="flex items-center gap-2 text-white/55 hover:text-white transition-colors"
            >
              <Home size={16} className="text-white/35" />
              Home
            </Link>

            <span className="text-white/25">/</span>

            <Link
              to="/store"
              className="flex items-center gap-2 text-white/55 hover:text-white transition-colors"
            >
              <StoreIcon size={16} className="text-white/35" />
              Store
            </Link>

            <span className="text-white/25">/</span>

            <span className="text-white font-black truncate max-w-[220px] sm:max-w-[360px]">
              {product.title}
            </span>
          </div>
        </div>

        {/* ================= MAIN CONTENT ================= */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Gallery */}
          <div className="lg:col-span-7">
            <ProductGallery images={product.images} title={product.title} />

            {/* Small meta row */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {product.isFeatured && (
                <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70 px-3 py-1">
                  Featured
                </Badge>
              )}
              {product.badge && (
                <Badge className="rounded-full bg-accent text-black font-black px-3 py-1">
                  {product.badge}
                </Badge>
              )}
              {product.availability && (
                <Badge className="rounded-full bg-black/30 border border-white/10 text-white/70 px-3 py-1">
                  {product.availability}
                </Badge>
              )}
            </div>
          </div>

          {/* Right: Info (sticky on desktop) */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              {/* ✅ onAddToCart prop: Add basanda cart açılsın */}
              <ProductInfo product={product} onAddToCart={handleAddToCart} />
            </div>
          </div>
        </div>

        {/* ================= REVIEWS ================= */}
        <div className="mt-10">
          <Separator className="bg-white/10" />
          <div className="mt-8">
            <ReviewsList productId={product.id} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetail;
