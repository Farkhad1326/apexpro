import React, { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ Tərcümə Hook-u

import { getProductBySlug } from "@/client/features/store/services/storeService";

import ProductGallery from "@/client/features/store/components/ProductGallery";
import ProductInfo from "@/client/features/store/components/ProductInfo";
import { Button } from "@/shared/ui/shadcn/button";
import { cx } from "@/client/features/store/lib/helpers";

export default function DashboardStoreProductDetail() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const navigate = useNavigate();

  const product = useMemo(() => getProductBySlug(slug), [slug]);

  // --- MƏHSUL TAPILMAYANDA ---
  if (!product) {
    return (
      <div className="rounded-3xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/40 backdrop-blur-xl p-10 text-center animate-in fade-in duration-500 shadow-sm dark:shadow-none transition-colors">
        <h2 className="text-2xl font-black text-zinc-900 dark:text-white transition-colors">
          {t("dashboard.store.not_found_title")}
        </h2>
        <p className="mt-2 text-zinc-500 dark:text-white/50 text-sm max-w-sm mx-auto transition-colors">
          {t("dashboard.store.not_found_desc")}
        </p>

        <Button
          onClick={() => navigate("/dashboard/store")}
          className="mt-6 bg-lime-500 dark:bg-[#D4F458] text-white dark:text-black font-black rounded-full px-8 hover:bg-zinc-900 dark:hover:bg-white transition-all shadow-md"
        >
          {t("dashboard.store.back_to_store")}
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* ✅ HEADER CONTROLS */}
      <div className="flex items-center justify-between gap-3 mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className={cx(
            "h-11 rounded-full px-5 transition-all",
            "bg-white dark:bg-white/5 hover:bg-zinc-100 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/10",
            "text-zinc-600 dark:text-white/80 hover:text-zinc-900 dark:hover:text-white shadow-sm dark:shadow-none"
          )}
        >
          <ChevronLeft size={18} className="mr-1 text-lime-600 dark:text-[#D4F458]" />
          <span className="font-bold uppercase tracking-widest text-xs">{t("dashboard.store.back")}</span>
        </Button>

        <Button
          onClick={() => navigate("/dashboard/store/checkout")}
          className="rounded-full bg-lime-500 dark:bg-[#D4F458] text-white dark:text-black font-black px-6 shadow-md hover:scale-105 transition-transform"
        >
          {t("dashboard.store.checkout")}
        </Button>
      </div>

      {/* ✅ PRODUCT LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        
        {/* Sol: Qalereya */}
        <div className="xl:col-span-7">
          <div className="rounded-3xl overflow-hidden border border-zinc-100 dark:border-white/5 shadow-sm">
            <ProductGallery images={product.images} title={product.title} />
          </div>
        </div>

        {/* Sağ: Məlumat Paneli */}
        <div className="xl:col-span-5">
          <div className="xl:sticky xl:top-6">
            <ProductInfo product={product} />
          </div>
        </div>

      </div>

    </div>
  );
}