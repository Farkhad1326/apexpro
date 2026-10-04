import React, { useMemo } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası
import {
  CheckCircle2,
  ChevronLeft,
  Package,
  ShieldCheck,
  Truck,
  ArrowRight
} from "lucide-react";

import {
  cx,
  formatPrice,
  normalizeImageUrl,
  readStorage,
} from "@/client/features/store/lib/helpers";

import { Button } from "@/shared/ui/shadcn/button";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Separator } from "@/shared/ui/shadcn/separator";

const LS_ORDERS_KEY = "apexpro.store.orders.v1";

const OrderConfirmation = () => {
  const { t } = useTranslation(); // ✅ Tərcümə Hook-u
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Order Retrieval Logic
  const order = useMemo(() => {
    const fromState = location?.state?.order;
    if (fromState?.id) return fromState;

    const stored = readStorage(LS_ORDERS_KEY, []);
    if (!Array.isArray(stored)) return null;

    return stored.find((o) => String(o.id) === String(orderId)) || null;
  }, [location?.state?.order, orderId]);

  // --- ORDER NOT FOUND STATE ---
  if (!order) {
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
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center">
              <Package size={28} className="text-zinc-900 dark:text-accent" />
            </div>

            <h2 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
              {t("store.confirmation.not_found_title")}
            </h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-white/55">
              {t("store.confirmation.not_found_desc")}
            </p>

            <Button
              onClick={() => navigate("/store")}
              className={cx(
                "mt-8 h-12 rounded-full px-8 font-bold transition-all active:scale-95",
                "bg-zinc-900 text-white hover:bg-zinc-800",
                "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]"
              )}
            >
              {t("store.confirmation.back_to_store")}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const currency = order?.totals?.currency || "USD";

  return (
    <section className="relative min-h-screen pt-24 pb-20 overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-300">
      
      {/* Background Effects */}
      <div className="hidden dark:block pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-accent/15 blur-[90px]" />
        <div className="absolute top-20 -right-52 h-[520px] w-[520px] rounded-full bg-white/5 blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
      </div>

      <div className="container relative z-10 px-4 sm:px-6">
        
        {/* Top Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/store")}
            className={cx(
              "h-11 rounded-full px-5 w-fit font-medium transition-all",
              "bg-white border border-gray-200 text-zinc-700 hover:bg-gray-100 hover:text-black shadow-sm",
              "dark:bg-white/5 dark:border-white/10 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white dark:shadow-none"
            )}
          >
            <ChevronLeft size={18} className="mr-2 text-zinc-900 dark:text-accent" />
            {t("store.confirmation.back_to_store")}
          </Button>

          <Badge className="rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-accent dark:text-black dark:border-transparent font-black px-4 py-1.5 shadow-sm">
            {t("store.confirmation.badge_confirmed")}
          </Badge>
        </div>

        {/* Success Header Card */}
        <div
          className={cx(
            "mt-8 rounded-3xl p-6 sm:p-8 transition-colors duration-300",
            "bg-white border border-gray-200 shadow-sm",
            "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_35px_rgba(0,0,0,0.45)]"
          )}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="flex items-start gap-5">
              <div className={cx(
                "h-16 w-16 rounded-full flex items-center justify-center shrink-0 shadow-sm",
                "bg-emerald-50 border border-emerald-100",
                "dark:bg-accent/15 dark:border-accent/25 dark:shadow-[0_0_25px_rgba(212,244,88,0.14)]"
              )}>
                <CheckCircle2 size={32} className="text-emerald-600 dark:text-accent" />
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
                  {t("store.confirmation.thanks_title")}
                </h1>
                <p className="mt-2 text-sm text-gray-500 dark:text-white/55 leading-relaxed max-w-xl">
                  {t("store.confirmation.thanks_desc", { email: order?.customer?.email })}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge className="rounded-md bg-gray-100 text-gray-600 border border-gray-200 dark:bg-white/5 dark:border-white/10 dark:text-white/70 px-2.5 py-1">
                    {t("store.confirmation.order_id_label")} <span className="ml-1 text-zinc-900 dark:text-white font-bold">{order.id}</span>
                  </Badge>

                  <Badge className="rounded-md bg-gray-100 text-gray-600 border border-gray-200 dark:bg-white/5 dark:border-white/10 dark:text-white/70 px-2.5 py-1 uppercase">
                    {t("store.confirmation.status_label")} <span className="ml-1 text-zinc-900 dark:text-white font-bold">{order.status}</span>
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <Button
                asChild
                className={cx(
                  "h-12 rounded-xl px-8 font-bold transition-all active:scale-95",
                  "bg-zinc-900 text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/10",
                  "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_22px_rgba(212,244,88,0.22)]"
                )}
              >
                <Link to="/store">
                  {t("store.confirmation.continue_shopping")}
                  <ArrowRight size={16} className="ml-2" />
                </Link>
              </Button>

              <Button
                asChild
                variant="ghost"
                className={cx(
                  "h-12 rounded-xl px-8 font-bold transition-all",
                  "bg-white border border-gray-200 text-zinc-700 hover:bg-gray-50",
                  "dark:bg-white/5 dark:border-white/10 dark:text-white/80 dark:hover:bg-white/10"
                )}
              >
                <Link to="/dashboard">{t("store.confirmation.view_dashboard")}</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Trust Blocks */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: <ShieldCheck size={20} />, title: t("store.confirmation.trust.protected_title"), desc: t("store.confirmation.trust.protected_desc") },
            { icon: <Truck size={20} />, title: t("store.confirmation.trust.shipping_title"), desc: t("store.confirmation.trust.shipping_desc") },
            { icon: <Package size={20} />, title: t("store.confirmation.trust.tracking_title"), desc: t("store.confirmation.trust.tracking_desc") },
          ].map((item, i) => (
            <div 
              key={i} 
              className={cx(
                "rounded-2xl p-4 flex items-center gap-4 transition-colors",
                "bg-white border border-gray-200",
                "dark:bg-black/30 dark:border-white/10"
              )}
            >
               <div className="h-10 w-10 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center text-zinc-900 dark:text-accent shrink-0">
                 {item.icon}
               </div>
               <div>
                 <p className="text-sm font-bold text-zinc-900 dark:text-white">{item.title}</p>
                 <p className="text-xs text-gray-500 dark:text-white/45">{item.desc}</p>
               </div>
            </div>
          ))}
        </div>

        {/* Order Details Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT: Items List */}
          <div className="lg:col-span-7">
            <div
              className={cx(
                "rounded-3xl p-6 sm:p-8 transition-colors",
                "bg-white border border-gray-200 shadow-sm",
                "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl"
              )}
            >
              <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-white">
                {t("store.confirmation.items_title")}
              </h3>

              <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

              <div className="space-y-4">
                {order.items?.map((it, idx) => {
                  const img = normalizeImageUrl(it.image);

                  return (
                    <div
                      key={`${it.productId}-${idx}`}
                      className={cx(
                        "flex items-center gap-4 rounded-2xl p-3 sm:p-4",
                        "bg-gray-50 border border-gray-100",
                        "dark:bg-black/30 dark:border-white/5"
                      )}
                    >
                      <div className="h-16 w-16 rounded-xl overflow-hidden bg-white border border-gray-200 dark:bg-white/5 dark:border-white/10 shrink-0">
                        <img
                          src={img}
                          alt={it.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate text-zinc-900 dark:text-white">{it.title}</p>
                        <p className="text-xs text-gray-500 dark:text-white/45 mt-1">
                          {t("store.confirmation.qty_label")}: <span className="font-bold text-zinc-700 dark:text-white/80">{it.qty}</span>
                        </p>
                      </div>

                      <p className="text-sm font-black whitespace-nowrap text-zinc-900 dark:text-white">
                        {formatPrice(Number(it.price) * Number(it.qty), currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Summary & Address */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Payment & Totals */}
            <div
              className={cx(
                "rounded-3xl p-6 sm:p-8 transition-colors",
                "bg-white border border-gray-200 shadow-sm",
                "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl"
              )}
            >
              <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-white">
                {t("store.confirmation.payment_totals_title")}
              </h3>

              <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.confirmation.subtotal")}</span>
                  <span className="font-bold text-zinc-900 dark:text-white">
                    {formatPrice(order?.totals?.subtotal || 0, currency)}
                  </span>
                </div>

                {Number(order?.totals?.savings || 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.confirmation.savings")}</span>
                    <span className="font-bold text-emerald-600 dark:text-accent">
                      -{formatPrice(order?.totals?.savings || 0, currency)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.confirmation.shipping")}</span>
                  <span className="font-bold text-zinc-900 dark:text-white">
                    {Number(order?.totals?.shipping || 0) === 0
                      ? t("store.confirmation.shipping_free")
                      : formatPrice(order?.totals?.shipping || 0, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.confirmation.tax")}</span>
                  <span className="font-bold text-zinc-900 dark:text-white">
                    {formatPrice(order?.totals?.tax || 0, currency)}
                  </span>
                </div>

                <Separator className="bg-gray-100 dark:bg-white/10" />

                <div className="flex items-center justify-between">
                  <span className="text-zinc-900 dark:text-white/70 font-black text-base">{t("store.confirmation.total_label")}</span>
                  <span className="text-xl font-black text-zinc-900 dark:text-white">
                    {formatPrice(order?.totals?.total || 0, currency)}
                  </span>
                </div>

                <Separator className="bg-gray-100 dark:bg-white/10" />

                {/* Payment Method Display */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50 dark:border-white/10 dark:bg-black/30 p-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-white/45">
                    {t("store.confirmation.payment_method_label")}
                  </p>
                  <p className="mt-1 text-sm font-black text-zinc-900 dark:text-white">
                    {String(order?.payment?.method || "card").toUpperCase()}
                  </p>
                  <Badge className={cx(
                    "mt-2 rounded-md px-2 py-0.5 text-[10px] font-bold border",
                    order?.payment?.paid 
                        ? "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30"
                        : "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30"
                  )}>
                    {order?.payment?.paid ? t("store.confirmation.payment_paid") : t("store.confirmation.payment_cod")}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Address */}
            <div
              className={cx(
                "rounded-3xl p-6 sm:p-8 transition-colors",
                "bg-white border border-gray-200 shadow-sm",
                "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl"
              )}
            >
              <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-white">
                {t("store.confirmation.address_title")}
              </h3>

              <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

              <div className="text-sm text-gray-600 dark:text-white/60 leading-relaxed">
                <p className="font-bold text-zinc-900 dark:text-white text-base mb-1">
                  {order?.customer?.fullName}
                </p>
                <p>{order?.shippingAddress?.address1}</p>
                {order?.shippingAddress?.address2 && (
                   <p>{order.shippingAddress.address2}</p>
                )}
                <p>
                  {order?.shippingAddress?.city}, {order?.shippingAddress?.country}
                </p>
                <p className="font-medium mt-1">
                  {order?.shippingAddress?.postalCode}
                </p>
              </div>

              {order?.shippingAddress?.notes && (
                <div className="mt-4 rounded-xl bg-yellow-50 border border-yellow-100 p-3 dark:bg-yellow-500/10 dark:border-yellow-500/20">
                  <p className="text-xs font-bold text-yellow-700 dark:text-yellow-200 uppercase tracking-wide mb-1">
                    {t("store.confirmation.delivery_notes_label")}:
                  </p>
                  <p className="text-xs text-yellow-800 dark:text-yellow-100/80">
                    "{order.shippingAddress.notes}"
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-xs text-gray-500 dark:text-white/35">
          {t("store.confirmation.footer_hint")}{" "}
          <Link to="/store" className="font-bold text-zinc-900 hover:underline dark:text-accent">
            {t("store.confirmation.browse_store")}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default OrderConfirmation;