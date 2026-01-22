// client/features/store/pages/OrderConfirmation.jsx

import React, { useMemo } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  ChevronLeft,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";

import {
  cx,
  formatPrice,
  normalizeImageUrl,
  readStorage,
} from "../lib/helpers";

import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";
import { Separator } from "@/shared/ui/shared/separator";

const LS_ORDERS_KEY = "apexpro.store.orders.v1";

const OrderConfirmation = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  /**
   * ✅ Qəliz hissə:
   * - Checkout page navigate edəndə order-i location.state ilə göndərir
   * - refresh olsa state uçur, ona görə localStorage fallback lazımdır
   */
  const order = useMemo(() => {
    const fromState = location?.state?.order;
    if (fromState?.id) return fromState;

    const stored = readStorage(LS_ORDERS_KEY, []);
    if (!Array.isArray(stored)) return null;

    return stored.find((o) => String(o.id) === String(orderId)) || null;
  }, [location?.state?.order, orderId]);

  if (!order) {
    return (
      <section className="relative min-h-screen pt-28 pb-16 text-white overflow-hidden">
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
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <Package size={26} className="text-accent" />
            </div>

            <h2 className="text-2xl font-black tracking-tight">
              Order not found
            </h2>
            <p className="mt-2 text-sm text-white/55">
              This order may have expired or the link is incorrect.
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

  const currency = order?.totals?.currency || "USD";

  return (
    <section className="relative min-h-screen pt-28 pb-16 text-white overflow-hidden">
      {/* background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-accent/15 blur-[90px]" />
        <div className="absolute top-20 -right-52 h-[520px] w-[520px] rounded-full bg-white/5 blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
      </div>

      <div className="container relative z-10">
        {/* top */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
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

          <Badge className="rounded-full bg-accent text-black font-black px-4 py-2 shadow-[0_0_20px_rgba(212,244,88,0.2)]">
            Order Confirmed
          </Badge>
        </div>

        {/* success header */}
        <div
          className={cx(
            "mt-6 rounded-3xl p-6 sm:p-8",
            "border border-white/10 bg-white/[0.03]",
            "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
          )}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-full bg-accent/15 border border-accent/25 flex items-center justify-center shadow-[0_0_25px_rgba(212,244,88,0.14)]">
                <CheckCircle2 size={30} className="text-accent" />
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Thanks for your order!
                </h1>
                <p className="mt-2 text-sm text-white/55 leading-relaxed">
                  Your order has been placed successfully. We’ll send updates to{" "}
                  <span className="text-white font-bold">
                    {order?.customer?.email}
                  </span>
                  .
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70">
                    Order ID: <span className="ml-1 text-white font-black">{order.id}</span>
                  </Badge>

                  <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70">
                    Status: <span className="ml-1 text-white font-black">{order.status}</span>
                  </Badge>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                asChild
                className={cx(
                  "h-12 rounded-2xl px-6",
                  "bg-accent text-black font-black",
                  "hover:bg-[#c9e82e]",
                  "shadow-[0_0_22px_rgba(212,244,88,0.22)]",
                  "active:scale-[0.99] transition-all"
                )}
              >
                <Link to="/store">Continue shopping</Link>
              </Button>

              <Button
                asChild
                variant="ghost"
                className={cx(
                  "h-12 rounded-2xl px-6",
                  "bg-white/5 hover:bg-white/10",
                  "border border-white/10",
                  "text-white/80 hover:text-white"
                )}
              >
                <Link to="/dashboard">Go Dashboard</Link>
              </Button>
            </div>
          </div>

          {/* trust blocks */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-accent" />
                <p className="text-sm font-black">Protected</p>
              </div>
              <p className="mt-1 text-xs text-white/45">Payment & order secured.</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center gap-2">
                <Truck size={18} className="text-accent" />
                <p className="text-sm font-black">Fast shipping</p>
              </div>
              <p className="mt-1 text-xs text-white/45">24–48 hours (mock).</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center gap-2">
                <Package size={18} className="text-accent" />
                <p className="text-sm font-black">Tracking soon</p>
              </div>
              <p className="mt-1 text-xs text-white/45">We’ll email updates.</p>
            </div>
          </div>
        </div>

        {/* order summary */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* items */}
          <div className="lg:col-span-7">
            <div
              className={cx(
                "rounded-3xl p-5 sm:p-6",
                "border border-white/10 bg-white/[0.03]",
                "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <h3 className="text-xl font-black tracking-tight">
                Items
              </h3>

              <Separator className="my-5 bg-white/10" />

              <div className="space-y-3">
                {order.items?.map((it, idx) => {
                  const img = normalizeImageUrl(it.image);

                  return (
                    <div
                      key={`${it.productId}-${idx}`}
                      className={cx(
                        "flex items-center gap-3 rounded-2xl p-3",
                        "bg-black/30 border border-white/10"
                      )}
                    >
                      <div className="h-14 w-14 rounded-xl overflow-hidden border border-white/10 bg-white/5 shrink-0">
                        <img
                          src={img}
                          alt={it.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black truncate">{it.title}</p>
                        <p className="text-xs text-white/45 mt-0.5">
                          Qty: <span className="text-white/80 font-bold">{it.qty}</span>
                        </p>
                      </div>

                      <p className="text-sm font-black">
                        {formatPrice(Number(it.price) * Number(it.qty), currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* totals */}
          <div className="lg:col-span-5">
            <div
              className={cx(
                "rounded-3xl p-5 sm:p-6",
                "border border-white/10 bg-white/[0.03]",
                "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <h3 className="text-xl font-black tracking-tight">
                Payment & totals
              </h3>

              <Separator className="my-5 bg-white/10" />

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-white/55">Subtotal</span>
                  <span className="font-black text-white">
                    {formatPrice(order?.totals?.subtotal || 0, currency)}
                  </span>
                </div>

                {Number(order?.totals?.savings || 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-white/55">Savings</span>
                    <span className="font-black text-accent">
                      -{formatPrice(order?.totals?.savings || 0, currency)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-white/55">Shipping</span>
                  <span className="font-black text-white">
                    {Number(order?.totals?.shipping || 0) === 0
                      ? "Free"
                      : formatPrice(order?.totals?.shipping || 0, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-white/55">Tax</span>
                  <span className="font-black text-white">
                    {formatPrice(order?.totals?.tax || 0, currency)}
                  </span>
                </div>

                <Separator className="bg-white/10" />

                <div className="flex items-center justify-between">
                  <span className="text-white/70 font-black">Total</span>
                  <span className="text-lg font-black text-white">
                    {formatPrice(order?.totals?.total || 0, currency)}
                  </span>
                </div>

                <Separator className="bg-white/10" />

                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <p className="text-xs font-black uppercase tracking-widest text-white/45">
                    Payment method
                  </p>
                  <p className="mt-1 text-sm font-black text-white">
                    {String(order?.payment?.method || "card").toUpperCase()}
                  </p>
                  <p className="mt-1 text-xs text-white/45">
                    {order?.payment?.paid ? "Paid" : "Pay on delivery"}
                  </p>
                </div>
              </div>
            </div>

            {/* address */}
            <div
              className={cx(
                "mt-4 rounded-3xl p-5 sm:p-6",
                "border border-white/10 bg-white/[0.03]",
                "backdrop-blur-xl shadow-[0_0_35px_rgba(0,0,0,0.45)]"
              )}
            >
              <h3 className="text-xl font-black tracking-tight">
                Shipping address
              </h3>

              <Separator className="my-5 bg-white/10" />

              <p className="text-sm text-white/55 leading-relaxed">
                <span className="text-white font-black">
                  {order?.customer?.fullName}
                </span>
                <br />
                {order?.shippingAddress?.address1}
                {order?.shippingAddress?.address2 ? (
                  <>
                    <br />
                    {order.shippingAddress.address2}
                  </>
                ) : null}
                <br />
                {order?.shippingAddress?.city}, {order?.shippingAddress?.country}
                <br />
                {order?.shippingAddress?.postalCode}
              </p>

              {order?.shippingAddress?.notes ? (
                <p className="mt-3 text-xs text-white/45">
                  Notes: {order.shippingAddress.notes}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* bottom */}
        <div className="mt-8 text-center text-xs text-white/35">
          Want another order?{" "}
          <Link to="/store" className="text-accent font-black hover:text-[#c9e82e]">
            Browse Store
          </Link>
          .
        </div>
      </div>
    </section>
  );
};

export default OrderConfirmation;
