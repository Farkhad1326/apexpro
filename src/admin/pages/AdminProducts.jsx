// src/admin/pages/AdminProducts.jsx
import React, { useMemo, useState } from "react";

import {
  listProducts,
  upsertProduct,
  archiveProduct,
  restoreProduct,
} from "@/admin/features/store/products/services/productsService";

import ProductsHeader from "@/admin/features/store/products/components/ProductsHeader";
import ProductsToolbar from "@/admin/features/store/products/components/ProductsToolbar";
import ProductsGrid from "@/admin/features/store/products/components/ProductsGrid";
import ProductModal from "@/admin/features/store/products/components/ProductModal";

export default function AdminProducts() {
  const [q, setQ] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const rows = useMemo(() => {
    try {
      const all = listProducts({ includeArchived: true });
      const visible = showArchived ? all : all.filter((p) => !p.isArchived);

      const query = String(q || "").trim().toLowerCase();
      if (!query) return visible;

      return visible.filter((p) => {
        const hay = `${p.name || ""} ${p.slug || ""} ${p.brand || ""} ${p.category || ""}`.toLowerCase();
        return hay.includes(query);
      });
    } catch {
      return [];
    }
  }, [q, showArchived, refresh]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setError("");
    setModalOpen(true);
  };

  const onSaved = () => {
    setRefresh((x) => x + 1);
  };

  const onArchiveToggle = (p) => {
    try {
      setError("");
      if (p.isArchived) restoreProduct(p.id);
      else archiveProduct(p.id);
      setRefresh((x) => x + 1);
    } catch (e) {
      setError(e?.message || "Action failed.");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <ProductsHeader unitsDetected={rows.length} />

      <ProductsToolbar
        q={q}
        onQueryChange={setQ}
        showArchived={showArchived}
        onToggleArchived={setShowArchived}
        onCreate={openCreate}
      />

      <ProductsGrid
        rows={rows}
        error={error}
        onEdit={openEdit}
        onArchiveToggle={onArchiveToggle}
      />

      {/* MODAL MOUNT */}
      {modalOpen && (
        <ProductModal
          open
          initial={editing}
          onClose={closeModal}
          onSaved={onSaved}
          upsertProduct={upsertProduct}
        />
      )}
    </div>
  );
}
