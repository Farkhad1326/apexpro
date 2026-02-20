import React, { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";

import { listOrders, getOrderById } from "@/admin/features/store/orders/ordersService";

import OrdersHeader from "@/admin/features/store/orders/components/OrdersHeader";
import OrdersToolbar from "@/admin/features/store/orders/components/OrdersToolbar";
import OrdersGrid from "@/admin/features/store/orders/components/OrdersGrid";
import OrdersDrawer from "@/admin/features/store/orders/components/OrdersDrawer";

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

      let filtered = all;

      if (status !== "all") filtered = filtered.filter((o) => o.status === status);

      if (query) {
        filtered = filtered.filter((o) => {
          const hay = `${o.id} ${o.customer?.name || ""} ${o.customer?.email || ""} ${o.status || ""}`.toLowerCase();
          return hay.includes(query);
        });
      }

      return filtered;
    } catch {
      return [];
    }
  }, [q, status, refresh]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return getOrderById(selectedId);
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
