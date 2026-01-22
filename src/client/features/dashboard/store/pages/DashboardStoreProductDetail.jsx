import React, { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

import { getProductBySlug } from "@/client/features/store/model/storeService";

import ProductGallery from "@/client/features/store/components/ProductGallery";
import ProductInfo from "@/client/features/store/components/ProductInfo";
import { Button } from "@/shared/ui/shared/button";
import { cx } from "@/client/features/store/lib/helpers";

export default function DashboardStoreProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const product = useMemo(() => getProductBySlug(slug), [slug]);

  if (!product) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-8">
        <h2 className="text-xl font-black">Product not found</h2>
        <p className="mt-2 text-white/50 text-sm">
          This product may have been removed or slug is incorrect.
        </p>

        <Button
          onClick={() => navigate("/dashboard/store")}
          className="mt-5 bg-accent text-black font-black rounded-full"
        >
          Back to Dashboard Store
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* header */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className={cx(
            "h-11 rounded-full px-4",
            "bg-white/5 hover:bg-white/10 border border-white/10",
            "text-white/80 hover:text-white"
          )}
        >
          <ChevronLeft size={18} className="mr-1 text-accent" />
          Back
        </Button>

        <Button
          onClick={() => navigate("/dashboard/store/checkout")}
          className="rounded-full bg-accent text-black font-black"
        >
          Checkout
        </Button>
      </div>

      {/* layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        <div className="xl:col-span-5">
          <div className="xl:sticky xl:top-6">
            <ProductInfo product={product} />
          </div>
        </div>
      </div>
    </div>
  );
}
