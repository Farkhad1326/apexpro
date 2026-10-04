// src/admin/features/store/orders/pages/AdminOrders.jsx
import React, { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";

import { listOrders, getOrderById } from "@/admin/features/store/orders/services/ordersService";

import OrdersHeader from "@/admin/features/store/orders/components/OrdersHeader";
import OrdersToolbar from "@/admin/features/store/orders/components/OrdersToolbar";
import OrdersGrid from "@/admin/features/store/orders/components/OrdersGrid";
import OrdersDrawer from "@/admin/features/store/orders/components/OrdersDrawer";

// -----------------------------
// Helpers: make orders "UI-safe"
// -----------------------------
const clampQty = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.floor(n));
};

const computeItemsSubtotalCents = (items) => {
  const arr = Array.isArray(items) ? items : [];
  return arr.reduce((sum, it) => {
    const qty = clampQty(it?.qty ?? it?.quantity ?? 1);

    // Prefer explicit line total cents
    const lineCents =
      (typeof it?.lineTotalCentsSnapshot === "number" && it.lineTotalCentsSnapshot) ||
      (typeof it?.lineTotalCents === "number" && it.lineTotalCents);

    if (typeof lineCents === "number") return sum + lineCents;

    // else unit * qty
    const unitCents =
      (typeof it?.unitPriceCentsSnapshot === "number" && it.unitPriceCentsSnapshot) ||
      (typeof it?.unitPriceCents === "number" && it.unitPriceCents);

    if (typeof unitCents === "number") return sum + unitCents * qty;

    // last resort: dollars -> cents
    const unit = Number(it?.unitPrice ?? it?.price ?? 0) || 0;
    return sum + Math.round(unit * 100) * qty;
  }, 0);
};

const normalizeOrderForUI = (o) => {
  if (!o || typeof o !== "object") return o;

  const currency = o?.money?.currency || o?.totals?.currency || "USD";

  const itemsSubtotalCents = computeItemsSubtotalCents(o?.items);

  const subtotalCents =
    (typeof o?.money?.subtotalCents === "number" && o.money.subtotalCents) ||
    (typeof o?.subtotalCents === "number" && o.subtotalCents) ||
    (typeof o?.totals?.subtotalCents === "number" && o.totals.subtotalCents) ||
    itemsSubtotalCents;

  const shippingCents =
    (typeof o?.money?.shippingCents === "number" && o.money.shippingCents) ||
    (typeof o?.shippingCents === "number" && o.shippingCents) ||
    (typeof o?.totals?.shippingCents === "number" && o.totals.shippingCents) ||
    0;

  const taxCents =
    (typeof o?.money?.taxCents === "number" && o.money.taxCents) ||
    (typeof o?.taxCents === "number" && o.taxCents) ||
    (typeof o?.totals?.taxCents === "number" && o.totals.taxCents) ||
    0;

  const discountCents =
    (typeof o?.money?.discountCents === "number" && o.money.discountCents) ||
    (typeof o?.discountCents === "number" && o.discountCents) ||
    (typeof o?.totals?.discountCents === "number" && o.totals.discountCents) ||
    0;

  const computedTotalCents = Math.max(0, subtotalCents + shippingCents + taxCents - discountCents);

  const totalCents =
    (typeof o?.money?.totalCents === "number" && o.money.totalCents) ||
    (typeof o?.totalCents === "number" && o.totalCents) ||
    (typeof o?.totals?.totalCents === "number" && o.totals.totalCents) ||
    computedTotalCents;

  const customerName = o?.customer?.name || o?.customer?.fullName || "Guest";

  return {
    ...o,

    customer: {
      ...(o.customer || {}),
      name: customerName,
      fullName: customerName,
    },

    // keep money consistent
    money: {
      ...(o.money || {}),
      // overwrite with normalized numbers
      currency,
      subtotalCents,
      shippingCents,
      taxCents,
      discountCents,
      totalCents,
    },

    // ✅ provide totals for UI that expects it
    totals: {
      ...(o.totals || {}),
      currency,
      subtotalCents,
      shippingCents,
      taxCents,
      discountCents,
      totalCents,

      // dollars aliases (many UIs use these)
      subtotal: subtotalCents / 100,
      shipping: shippingCents / 100,
      tax: taxCents / 100,
      discount: discountCents / 100,
      total: totalCents / 100,
    },

    // convenience aliases
    subtotalCents,
    totalCents,
    subtotal: subtotalCents / 100,
    total: totalCents / 100,
  };
};

export default function AdminOrders() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");

  const rows = useMemo(() => {
    try {
      const all = listOrders();
      const query = String(q || "").trim().toLowerCase();

      let filtered = Array.isArray(all) ? all : [];

      if (status !== "all") filtered = filtered.filter((o) => o?.status === status);

      if (query) {
        filtered = filtered.filter((o) => {
          const hay = `${o?.id || ""} ${o?.customer?.name || ""} ${o?.customer?.email || ""} ${o?.status || ""}`
            .toLowerCase();
          return hay.includes(query);
        });
      }

      // ✅ make sure every row has totals/totalCents even if order lacks totals
      return filtered.map(normalizeOrderForUI);
    } catch {
      return [];
    }
  }, [q, status, refresh]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    try {
      const o = getOrderById(selectedId);
      return normalizeOrderForUI(o);
    } catch {
      return null;
    }
  }, [selectedId, refresh]);

  const openOrder = (id) => {
    setError("");
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const closeOrder = () => {
    setDrawerOpen(false);
    setSelectedId(null);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <OrdersHeader count={rows.length} />

      <OrdersToolbar
        q={q}
        onQ={setQ}
        status={status}
        onStatus={setStatus}
        onRefresh={() => setRefresh((x) => x + 1)}
      />

      {error && (
        <div className="p-4 bg-red-900/20 border border-red-500/50 flex items-center gap-3 text-red-500 font-mono text-xs uppercase tracking-wide">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      <OrdersGrid rows={rows} onOpen={openOrder} />

      {drawerOpen && (
        <OrdersDrawer
          open
          order={selected}
          onClose={closeOrder}
          onUpdated={() => setRefresh((x) => x + 1)}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
}