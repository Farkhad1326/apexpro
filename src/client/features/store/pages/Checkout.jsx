import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Truck, CreditCard, ChevronLeft, Sparkles, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası

import { useCart } from "@/client/features/store/model/CartContext";
import { useAuth } from "@/client/features/auth/model/AuthContext";

import {
  cx,
  formatPrice,
  normalizeImageUrl,
  uid,
  readStorage,
  writeStorage,
  clamp,
} from "@/client/features/store/lib/helpers";

// shadcn/ui
import { Button } from "@/shared/ui/shadcn/button";
import { Input } from "@/shared/ui/shadcn/input";
import { Textarea } from "@/shared/ui/shadcn/textarea";
import { Separator } from "@/shared/ui/shadcn/separator";
import { Badge } from "@/shared/ui/shadcn/badge";

const LS_ORDERS_KEY = "apexpro.store.orders.v1";

const Checkout = () => {
  const { t } = useTranslation(); // ✅ Tərcümə Hook-u
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    itemsDetailed,
    totalQty,
    currency,
    subtotal,
    savings,
    clearCart,
  } = useCart();

  const isEmpty = totalQty <= 0;

  // -----------------------------
  // Form State
  // -----------------------------
  const [form, setForm] = useState({
    email: user?.email || "",
    fullName: user?.name || "",
    phone: "",
    address1: "",
    address2: "",
    city: "",
    country: "Azerbaijan",
    postalCode: "",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("card");
  const [isPlacing, setIsPlacing] = useState(false);
  const [error, setError] = useState("");

  const shippingCost = useMemo(() => {
    return subtotal >= 80 ? 0 : 7.99;
  }, [subtotal]);

  const tax = useMemo(() => {
    return 0;
  }, []);

  const total = useMemo(() => {
    return Number((subtotal + shippingCost + tax).toFixed(2));
  }, [subtotal, shippingCost, tax]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const validate = () => {
    if (!form.email.trim()) return t("store.checkout.errors.email");
    if (!form.fullName.trim()) return t("store.checkout.errors.fullName");
    if (!form.phone.trim()) return t("store.checkout.errors.phone");
    if (!form.address1.trim()) return t("store.checkout.errors.address");
    if (!form.city.trim()) return t("store.checkout.errors.city");
    if (!form.country.trim()) return t("store.checkout.errors.country");
    if (!form.postalCode.trim()) return t("store.checkout.errors.postalCode");
    if (!paymentMethod) return t("store.checkout.errors.payment");
    return "";
  };

  const readOrders = () => {
    const data = readStorage(LS_ORDERS_KEY, []);
    return Array.isArray(data) ? data : [];
  };

  const placeOrder = async () => {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    if (isEmpty) {
      setError(t("store.checkout.errors.empty_cart"));
      return;
    }

    try {
      setIsPlacing(true);
      setError("");

      const orderId = uid("order");

      const order = {
        id: orderId,
        createdAt: new Date().toISOString(),
        status: "confirmed",
        customer: {
          email: form.email.trim(),
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
        },
        shippingAddress: {
          address1: form.address1.trim(),
          address2: form.address2.trim(),
          city: form.city.trim(),
          country: form.country.trim(),
          postalCode: form.postalCode.trim(),
          notes: form.notes.trim(),
        },
        payment: {
          method: paymentMethod,
          paid: paymentMethod !== "cash",
        },
        totals: {
          currency,
          subtotal: clamp(subtotal, 0, 999999),
          savings: clamp(savings, 0, 999999),
          shipping: clamp(shippingCost, 0, 999999),
          tax: clamp(tax, 0, 999999),
          total: clamp(total, 0, 999999),
        },
        items: itemsDetailed.map((x) => ({
          productId: x.productId,
          qty: x.qty,
          price: x.product?.price ?? 0,
          title: x.product?.title ?? "",
          image: x.product?.images?.[0] ?? "",
        })),
      };

      const prev = readOrders();
      writeStorage(LS_ORDERS_KEY, [order, ...prev]);

      clearCart();

      navigate(`/store/order-confirmation/${orderId}`, {
        state: { order },
        replace: true,
      });
    } catch (err) {
      setError(err?.message || t("store.checkout.errors.generic"));
    } finally {
      setIsPlacing(false);
    }
  };

  if (isEmpty) {
    return (
      <section className="relative min-h-screen pt-28 pb-16 overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-300">
        <div className="container relative z-10 px-4 sm:px-6 flex justify-center">
          <div
            className={cx(
              "rounded-3xl p-10 text-center max-w-lg w-full",
              "bg-white border border-gray-200 shadow-xl",
              "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-none"
            )}
          >
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center">
              <Truck size={28} className="text-zinc-900 dark:text-accent" />
            </div>

            <h2 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
              {t("store.checkout.empty.title")}
            </h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-white/55">
              {t("store.checkout.empty.subtitle")}
            </p>

            <Button
              onClick={() => navigate("/store")}
              className={cx(
                "mt-8 h-12 rounded-full px-8 font-bold transition-all active:scale-95",
                "bg-zinc-900 text-white hover:bg-zinc-800",
                "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_20px_rgba(212,244,88,0.25)]"
              )}
            >
              {t("store.checkout.empty.btn")}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-screen pt-24 pb-20 overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-300">
      
      <div className="hidden dark:block pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-accent/10 blur-[120px]" />
        <div className="absolute top-40 -right-60 h-[500px] w-[500px] rounded-full bg-purple-500/10 blur-[120px]" />
      </div>

      <div className="container relative z-10 px-4 sm:px-6">
        <div className="flex flex-col items-center sm:flex-row sm:justify-between gap-4">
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
            {t("store.checkout.back_btn")}
          </Button>

          <div className="inline-flex items-center gap-2 rounded-full px-4 py-2 bg-white/50 border border-gray-200 backdrop-blur-md dark:bg-white/5 dark:border-white/10 shadow-sm">
            <Sparkles size={14} className="text-zinc-900 dark:text-accent" />
            <span className="text-xs font-black uppercase tracking-widest text-zinc-600 dark:text-white/70">
              {t("store.checkout.secure_label")}
            </span>
          </div>
        </div>

        <div className="mt-8 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-900 dark:text-white">
            {t("store.checkout.title")}
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-white/55">
            {t("store.checkout.subtitle")}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT: Form */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Step 1: Shipping */}
            <div
              className={cx(
                "rounded-3xl p-6 transition-colors duration-300",
                "bg-white border border-gray-200 shadow-sm",
                "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-white/45">
                    {t("store.checkout.step1_label")}
                  </p>
                  <h3 className="mt-1 text-xl font-black tracking-tight text-zinc-900 dark:text-white">
                    {t("store.checkout.shipping_title")}
                  </h3>
                </div>
                <Badge className="rounded-full bg-gray-100 text-gray-600 border border-gray-200 dark:bg-white/5 dark:border-white/10 dark:text-white/70">
                  {t("store.checkout.delivery_badge")}
                </Badge>
              </div>

              <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.email")}</p>
                  <Input
                    value={form.email}
                    onChange={update("email")}
                    placeholder="name@example.com"
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.name")}</p>
                  <Input
                    value={form.fullName}
                    onChange={update("fullName")}
                    placeholder="John Doe"
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.phone")}</p>
                  <Input
                    value={form.phone}
                    onChange={update("phone")}
                    placeholder="+994 50 ..."
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.country")}</p>
                  <Input
                    value={form.country}
                    onChange={update("country")}
                    placeholder="Azerbaijan"
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.address1")}</p>
                  <Input
                    value={form.address1}
                    onChange={update("address1")}
                    placeholder={t("store.checkout.form.address1_placeholder")}
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.address2")}</p>
                  <Input
                    value={form.address2}
                    onChange={update("address2")}
                    placeholder={t("store.checkout.form.address2_placeholder")}
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.city")}</p>
                  <Input
                    value={form.city}
                    onChange={update("city")}
                    placeholder="Baku"
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.postalCode")}</p>
                  <Input
                    value={form.postalCode}
                    onChange={update("postalCode")}
                    placeholder="AZ1000"
                    className="h-12 rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">{t("store.checkout.form.notes")}</p>
                  <Textarea
                    value={form.notes}
                    onChange={update("notes")}
                    placeholder={t("store.checkout.form.notes_placeholder")}
                    className="min-h-[100px] rounded-xl bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900 dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Payment */}
            <div
              className={cx(
                "rounded-3xl p-6 transition-colors duration-300",
                "bg-white border border-gray-200 shadow-sm",
                "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-white/45">
                    {t("store.checkout.step2_label")}
                  </p>
                  <h3 className="mt-1 text-xl font-black tracking-tight text-zinc-900 dark:text-white">
                    {t("store.checkout.payment_title")}
                  </h3>
                </div>
                <Badge className="rounded-full bg-gray-100 text-gray-600 border border-gray-200 dark:bg-white/5 dark:border-white/10 dark:text-white/70">
                  {t("store.checkout.payment_badge")}
                </Badge>
              </div>

              <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { key: "card", label: t("store.checkout.payment_methods.card"), icon: <CreditCard size={18} /> },
                  { key: "paypal", label: t("store.checkout.payment_methods.paypal"), icon: <ShieldCheck size={18} /> },
                  { key: "cash", label: t("store.checkout.payment_methods.cash"), icon: <Truck size={18} /> },
                ].map((m) => {
                  const active = paymentMethod === m.key;

                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setPaymentMethod(m.key)}
                      className={cx(
                        "rounded-2xl p-4 text-left border transition-all duration-300",
                        active 
                          ? "bg-gray-50 border-zinc-900 ring-1 ring-zinc-900 dark:bg-black/40 dark:border-accent dark:ring-accent dark:shadow-[0_0_15px_rgba(212,244,88,0.15)]" 
                          : "bg-white border-gray-200 hover:bg-gray-50 dark:bg-white/[0.03] dark:border-white/10 dark:hover:bg-white/[0.06] dark:hover:border-white/20"
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div
                            className={cx(
                              "h-9 w-9 rounded-full flex items-center justify-center shrink-0 border transition-colors",
                              active 
                                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-accent dark:text-black dark:border-accent" 
                                : "bg-gray-100 text-gray-500 border-gray-200 dark:bg-white/5 dark:text-white/70 dark:border-white/10"
                            )}
                          >
                            {m.icon}
                          </div>
                          <div>
                            <p className={cx("text-sm font-black", active ? "text-zinc-900 dark:text-white" : "text-gray-600 dark:text-white/70")}>
                                {m.label}
                            </p>
                            <p className="text-[10px] text-gray-400 dark:text-white/40 mt-0.5 whitespace-nowrap">
                              {m.key === "cash" ? t("store.checkout.payment_hint.cash") : t("store.checkout.payment_hint.mock")}
                            </p>
                          </div>
                        </div>

                        <div className={cx(
                             "h-4 w-4 rounded-full border flex items-center justify-center",
                             active 
                               ? "border-zinc-900 dark:border-accent" 
                               : "border-gray-300 dark:border-white/30"
                        )}>
                            {active && (
                                <div className="h-2 w-2 rounded-full bg-zinc-900 dark:bg-accent" />
                            )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200 flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* RIGHT: Order Summary */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28 space-y-6">
              <div
                className={cx(
                  "rounded-3xl p-6 transition-colors duration-300",
                  "bg-white border border-gray-200 shadow-sm",
                  "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_35px_rgba(0,0,0,0.45)]"
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-white/45">
                      {t("store.checkout.summary_label")}
                    </p>
                    <h3 className="mt-1 text-xl font-black tracking-tight text-zinc-900 dark:text-white">
                      {t("store.checkout.summary_items", { count: totalQty })}
                    </h3>
                  </div>

                  <Link
                    to="/store"
                    className="text-xs font-bold text-zinc-900 hover:underline dark:text-accent dark:hover:text-[#c9e82e] transition-colors"
                  >
                    {t("store.checkout.edit_cart")}
                  </Link>
                </div>

                <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-white/10">
                  {itemsDetailed.map((it) => {
                    const p = it.product;
                    const img = normalizeImageUrl(p?.images?.[0]);

                    return (
                      <div
                        key={it.productId}
                        className={cx(
                          "flex items-center gap-3 rounded-2xl p-3",
                          "bg-gray-50 border border-gray-100",
                          "dark:bg-black/30 dark:border-white/10"
                        )}
                      >
                        <div className="h-14 w-14 rounded-xl overflow-hidden bg-white border border-gray-200 dark:bg-white/5 dark:border-white/10 shrink-0">
                          <img
                            src={img}
                            alt={p?.title || "Product"}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate text-zinc-900 dark:text-white">{p?.title}</p>
                          <p className="text-xs text-gray-500 dark:text-white/45 mt-0.5">
                            {t("store.checkout.qty_label")}: <span className="font-bold text-zinc-700 dark:text-white/80">{it.qty}</span>
                          </p>
                        </div>

                        <p className="text-sm font-black whitespace-nowrap text-zinc-900 dark:text-white">
                          {formatPrice(it.lineTotal, currency)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.checkout.subtotal")}</span>
                    <span className="font-bold text-zinc-900 dark:text-white">
                      {formatPrice(subtotal, currency)}
                    </span>
                  </div>

                  {savings > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.checkout.savings")}</span>
                      <span className="font-bold text-emerald-600 dark:text-accent">
                        -{formatPrice(savings, currency)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.checkout.shipping")}</span>
                    <span className="font-bold text-zinc-900 dark:text-white">
                      {shippingCost === 0 ? t("store.checkout.shipping_free") : formatPrice(shippingCost, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-white/55 font-medium">{t("store.checkout.tax")}</span>
                    <span className="font-bold text-zinc-900 dark:text-white">
                      {formatPrice(tax, currency)}
                    </span>
                  </div>

                  <Separator className="bg-gray-200 dark:bg-white/10" />

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-900 dark:text-white/70 font-black text-base">{t("store.checkout.total_label")}</span>
                    <span className="text-2xl font-black text-zinc-900 dark:text-white">
                      {formatPrice(total, currency)}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={isPlacing}
                  onClick={placeOrder}
                  className={cx(
                    "mt-6 w-full h-14 rounded-2xl font-black text-base transition-all active:scale-[0.99]",
                    "bg-zinc-900 text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/10",
                    "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_22px_rgba(212,244,88,0.22)]",
                    isPlacing ? "opacity-70 cursor-not-allowed" : ""
                  )}
                >
                  {isPlacing ? t("store.checkout.processing_btn") : t("store.checkout.pay_btn", { price: formatPrice(total, currency) })}
                </Button>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-gray-50 border border-gray-100 dark:bg-black/30 dark:border-white/10">
                    <ShieldCheck size={18} className="text-zinc-900 dark:text-accent mb-1" />
                    <p className="text-[10px] font-bold text-gray-500 dark:text-white/60">{t("store.checkout.trust.ssl")}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-gray-50 border border-gray-100 dark:bg-black/30 dark:border-white/10">
                    <CheckCircle2 size={18} className="text-zinc-900 dark:text-accent mb-1" />
                    <p className="text-[10px] font-bold text-gray-500 dark:text-white/60">{t("store.checkout.trust.money_back")}</p>
                  </div>
                </div>

                <p className="mt-4 text-[10px] text-gray-400 dark:text-white/35 text-center">
                  {t("store.checkout.terms_hint")}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center text-xs text-gray-500 dark:text-white/35">
          {t("store.checkout.footer.help")} <Link to="/contact" className="font-bold text-zinc-900 hover:underline dark:text-accent">{t("store.checkout.footer.contact")}</Link>
        </div>
      </div>
    </section>
  );
};

export default Checkout;