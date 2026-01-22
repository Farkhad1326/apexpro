// client/features/store/pages/Checkout.jsx

import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Truck, CreditCard, ChevronLeft, Sparkles } from "lucide-react";

import { useCart } from "../model/CartContext";
import { useAuth } from "@/client/features/auth/model/AuthContext";

import {
  cx,
  formatPrice,
  normalizeImageUrl,
  uid,
  readStorage,
  writeStorage,
  clamp,
} from "../lib/helpers";

// shadcn/ui (səndə hazırdır)
import { Button } from "@/shared/ui/shared/button";
import { Input } from "@/shared/ui/shared/input";
import { Textarea } from "@/shared/ui/shared/textarea";
import { Separator } from "@/shared/ui/shared/separator";
import { Badge } from "@/shared/ui/shared/badge";

const LS_ORDERS_KEY = "apexpro.store.orders.v1";

const Checkout = () => {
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
  // Simple checkout form state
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
    // mock shipping: free over $80
    return subtotal >= 80 ? 0 : 7.99;
  }, [subtotal]);

  const tax = useMemo(() => {
    // mock tax: 0 (sonra backend ilə vergi hesablaya bilərik)
    return 0;
  }, []);

  const total = useMemo(() => {
    return Number((subtotal + shippingCost + tax).toFixed(2));
  }, [subtotal, shippingCost, tax]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const validate = () => {
    if (!form.email.trim()) return "Email is required.";
    if (!form.fullName.trim()) return "Full name is required.";
    if (!form.phone.trim()) return "Phone number is required.";
    if (!form.address1.trim()) return "Address is required.";
    if (!form.city.trim()) return "City is required.";
    if (!form.country.trim()) return "Country is required.";
    if (!form.postalCode.trim()) return "Postal code is required.";
    if (!paymentMethod) return "Please select a payment method.";
    return "";
  };

  const readOrders = () => {
    const data = readStorage(LS_ORDERS_KEY, []);
    return Array.isArray(data) ? data : [];
  };

  const placeOrder = async () => {
    /**
     * ✅ Qəliz hissə:
     * Biz indi backend olmadığı üçün "mock order" yaradırıq.
     * - orderId generasiya edirik
     * - localStorage-a order əlavə edirik
     * - cart-i təmizləyib confirmation səhifəsinə yönləndiririk
     *
     * Sonra backend gələndə:
     * - bu hissə API call ilə əvəz olunacaq
     * - UI eyni qalacaq ✅
     */
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    if (isEmpty) {
      setError("Your cart is empty.");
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
          method: paymentMethod, // "card" | "paypal" | "cash"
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
      setError(err?.message || "Failed to place order.");
    } finally {
      setIsPlacing(false);
    }
  };

  // -----------------------------
  // Empty cart UI
  // -----------------------------
  if (isEmpty) {
    return (
      <section className="relative min-h-screen pt-24 pb-12 sm:pt-28 sm:pb-16 text-white overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-20 -left-20 sm:-top-40 sm:-left-40 h-[300px] w-[300px] sm:h-[520px] sm:w-[520px] rounded-full bg-accent/15 blur-[60px] sm:blur-[90px]" />
          <div className="absolute top-10 -right-20 sm:top-20 sm:-right-52 h-[300px] w-[300px] sm:h-[520px] sm:w-[520px] rounded-full bg-white/5 blur-[80px] sm:blur-[110px]" />
          <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
        </div>

        <div className="container relative z-10 px-4 sm:px-6">
          <div
            className={cx(
              "rounded-3xl p-6 sm:p-10 text-center",
              "border border-white/10 bg-white/[0.03]",
              "backdrop-blur-xl"
            )}
          >
            <div className="mx-auto mb-4 h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <Truck size={24} className="text-accent sm:w-[26px] sm:h-[26px]" />
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Your cart is empty
            </h2>
            <p className="mt-2 text-sm text-white/55">
              Add products to your cart to proceed with checkout.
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
              Browse Store
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // -----------------------------
  // Main checkout UI
  // -----------------------------
  return (
    <section className="relative min-h-screen pt-24 pb-12 sm:pt-28 sm:pb-16 text-white overflow-hidden">
      {/* background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -left-20 sm:-top-40 sm:-left-40 h-[300px] w-[300px] sm:h-[520px] sm:w-[520px] rounded-full bg-accent/15 blur-[60px] sm:blur-[90px]" />
        <div className="absolute top-10 -right-20 sm:top-20 sm:-right-52 h-[300px] w-[300px] sm:h-[520px] sm:w-[520px] rounded-full bg-white/5 blur-[80px] sm:blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
      </div>

      <div className="container relative z-10 px-4 sm:px-6">
        {/* top bar */}
        <div className="flex flex-col items-center sm:flex-row sm:justify-between gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className={cx(
              "h-10 sm:h-11 rounded-full px-4 w-full sm:w-fit justify-center sm:justify-start",
              "bg-white/5 hover:bg-white/10",
              "border border-white/10",
              "text-white/80 hover:text-white",
              "active:scale-95 transition-all"
            )}
          >
            <ChevronLeft size={18} className="mr-1 text-accent" />
            Back
          </Button>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-xl">
            <Sparkles size={14} className="text-accent sm:w-4 sm:h-4" />
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/70">
              Secure Checkout
            </span>
          </div>
        </div>

        {/* title */}
        <div className="mt-6 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tighter">
            Checkout
          </h1>
          <p className="mt-2 text-sm text-white/55">
            Complete your order in under 1 minute.
          </p>
        </div>

        <div className="mt-6 sm:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* LEFT: form */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            {/* Shipping */}
            <div
              className={cx(
                "rounded-3xl p-4 sm:p-6",
                "border border-white/10 bg-white/[0.03]",
                "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/45">
                    Step 1
                  </p>
                  <h3 className="mt-1 text-lg sm:text-xl font-black tracking-tight">
                    Shipping details
                  </h3>
                </div>

                <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70 text-[10px] sm:text-xs">
                  Delivery
                </Badge>
              </div>

              <Separator className="my-4 sm:my-5 bg-white/10" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Email
                  </p>
                  <Input
                    value={form.email}
                    onChange={update("email")}
                    placeholder="name@example.com"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Full name
                  </p>
                  <Input
                    value={form.fullName}
                    onChange={update("fullName")}
                    placeholder="Your full name"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Phone
                  </p>
                  <Input
                    value={form.phone}
                    onChange={update("phone")}
                    placeholder="+994 ..."
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Country
                  </p>
                  <Input
                    value={form.country}
                    onChange={update("country")}
                    placeholder="Country"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Address line 1
                  </p>
                  <Input
                    value={form.address1}
                    onChange={update("address1")}
                    placeholder="Street, building, apartment"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Address line 2 (optional)
                  </p>
                  <Input
                    value={form.address2}
                    onChange={update("address2")}
                    placeholder="Extra details"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    City
                  </p>
                  <Input
                    value={form.city}
                    onChange={update("city")}
                    placeholder="City"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Postal code
                  </p>
                  <Input
                    value={form.postalCode}
                    onChange={update("postalCode")}
                    placeholder="AZXXXX"
                    className="h-11 sm:h-12 rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/40">
                    Notes (optional)
                  </p>
                  <Textarea
                    value={form.notes}
                    onChange={update("notes")}
                    placeholder="Delivery notes..."
                    className="min-h-[100px] sm:min-h-[110px] rounded-2xl bg-black/30 border-white/10 text-white placeholder:text-white/30 text-base sm:text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Payment */}
            <div
              className={cx(
                "rounded-3xl p-4 sm:p-6",
                "border border-white/10 bg-white/[0.03]",
                "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/45">
                    Step 2
                  </p>
                  <h3 className="mt-1 text-lg sm:text-xl font-black tracking-tight">
                    Payment method
                  </h3>
                </div>

                <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70 text-[10px] sm:text-xs">
                  Payment
                </Badge>
              </div>

              <Separator className="my-4 sm:my-5 bg-white/10" />

              {/* ✅ Qəliz hissə:
                RadioGroup istifadə etmədən custom seçim düzəldirik.
                Bu daha stabil olur (səndə hansı UI library olduğunu bilmədən).
              */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { key: "card", label: "Card", icon: <CreditCard size={18} /> },
                  { key: "paypal", label: "PayPal", icon: <ShieldCheck size={18} /> },
                  { key: "cash", label: "Cash", icon: <Truck size={18} /> },
                ].map((m) => {
                  const active = paymentMethod === m.key;

                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setPaymentMethod(m.key)}
                      className={cx(
                        "rounded-2xl p-3 sm:p-4 text-left",
                        "border transition-all",
                        "bg-black/30",
                        active
                          ? "border-accent/45 shadow-[0_0_22px_rgba(212,244,88,0.14)]"
                          : "border-white/10 hover:border-white/20 hover:bg-white/[0.03]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div
                            className={cx(
                              "h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center shrink-0",
                              "border",
                              active ? "bg-accent text-black border-black/20" : "bg-white/5 border-white/10 text-white/70"
                            )}
                          >
                            {m.icon}
                          </div>
                          <div>
                            <p className="text-sm font-black">{m.label}</p>
                            <p className="text-[10px] sm:text-xs text-white/45 mt-0.5 whitespace-nowrap">
                              {m.key === "cash" ? "Pay on delivery" : "Mock payment"}
                            </p>
                          </div>
                        </div>

                        <div
                          className={cx(
                            "h-4 w-4 rounded-full border shrink-0",
                            active ? "border-accent bg-accent" : "border-white/30"
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-3xl border border-red-500/30 bg-red-500/10 px-4 py-3 sm:px-5 sm:py-4 text-sm text-red-200">
                {error}
              </div>
            )}
          </div>

          {/* RIGHT: Order summary */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28 space-y-4">
              <div
                className={cx(
                  "rounded-3xl p-4 sm:p-6",
                  "border border-white/10 bg-white/[0.03]",
                  "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/45">
                      Order summary
                    </p>
                    <h3 className="mt-1 text-lg sm:text-xl font-black tracking-tight">
                      {totalQty} items
                    </h3>
                  </div>

                  <Link
                    to="/store"
                    className="text-xs font-black text-accent hover:text-[#c9e82e] transition-colors"
                  >
                    Edit cart
                  </Link>
                </div>

                <Separator className="my-4 sm:my-5 bg-white/10" />

                {/* Items */}
                <div className="space-y-3">
                  {itemsDetailed.map((it) => {
                    const p = it.product;
                    const img = normalizeImageUrl(p?.images?.[0]);

                    return (
                      <div
                        key={it.productId}
                        className={cx(
                          "flex items-center gap-3 rounded-2xl p-2.5 sm:p-3",
                          "bg-black/30 border border-white/10"
                        )}
                      >
                        <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl overflow-hidden border border-white/10 bg-white/5 shrink-0">
                          <img
                            src={img}
                            alt={p?.title || "Product"}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-black truncate">{p?.title}</p>
                          <p className="text-xs text-white/45 mt-0.5">
                            Qty: <span className="text-white/80 font-bold">{it.qty}</span>
                          </p>
                        </div>

                        <p className="text-sm font-black whitespace-nowrap">
                          {formatPrice(it.lineTotal, currency)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <Separator className="my-4 sm:my-5 bg-white/10" />

                {/* Totals */}
                <div className="space-y-2.5 sm:space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-white/55">Subtotal</span>
                    <span className="font-black text-white">
                      {formatPrice(subtotal, currency)}
                    </span>
                  </div>

                  {savings > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-white/55">Savings</span>
                      <span className="font-black text-accent">
                        -{formatPrice(savings, currency)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-white/55">Shipping</span>
                    <span className="font-black text-white">
                      {shippingCost === 0 ? "Free" : formatPrice(shippingCost, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-white/55">Tax</span>
                    <span className="font-black text-white">
                      {formatPrice(tax, currency)}
                    </span>
                  </div>

                  <Separator className="bg-white/10" />

                  <div className="flex items-center justify-between">
                    <span className="text-white/70 font-black">Total</span>
                    <span className="text-lg font-black text-white">
                      {formatPrice(total, currency)}
                    </span>
                  </div>
                </div>

                {/* Place order */}
                <Button
                  type="button"
                  disabled={isPlacing}
                  onClick={placeOrder}
                  className={cx(
                    "mt-5 w-full h-11 sm:h-12 rounded-2xl",
                    "bg-accent text-black font-black",
                    "hover:bg-[#c9e82e]",
                    "shadow-[0_0_22px_rgba(212,244,88,0.22)]",
                    "active:scale-[0.99] transition-all",
                    isPlacing ? "opacity-70 pointer-events-none" : ""
                  )}
                >
                  {isPlacing ? "Placing order..." : "Place Order"}
                </Button>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-3 sm:p-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={16} className="text-accent sm:w-[18px]" />
                      <p className="text-xs sm:text-sm font-black">Protected</p>
                    </div>
                    <p className="mt-1 text-[10px] sm:text-xs text-white/45">
                      Secure & trusted checkout.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-black/30 p-3 sm:p-4">
                    <div className="flex items-center gap-2">
                      <Truck size={16} className="text-accent sm:w-[18px]" />
                      <p className="text-xs sm:text-sm font-black">Fast delivery</p>
                    </div>
                    <p className="mt-1 text-[10px] sm:text-xs text-white/45">
                      Delivery 24–48h (mock).
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-[10px] sm:text-[11px] text-white/35 leading-relaxed text-center">
                  By placing this order, you agree to ApexPro policies (mock).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* bottom hint */}
        <div className="mt-6 sm:mt-8 text-center text-xs text-white/35">
          Need help? Visit{" "}
          <Link to="/faq" className="text-accent font-black hover:text-[#c9e82e]">
            FAQ
          </Link>
          .
        </div>
      </div>
    </section>
  );
};

export default Checkout;