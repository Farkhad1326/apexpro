// src/admin/features/orders/components/OrdersDrawer.jsx
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom"; // ✅ Sidebar altında qalmamaq üçün portal
import { X, AlertTriangle, Send } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";
import { ORDER_STATUSES, setOrderStatus, addOrderNote } from "@/admin/features/store/orders/services/ordersService";

export default function OrdersDrawer({ open, order, onClose, onUpdated, onError }) {
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  const o = order;

  const itemsTotal = useMemo(() => {
    const list = Array.isArray(o?.items) ? o.items : [];
    const computed = list.reduce((acc, it) => acc + Number(it.lineTotal || 0), 0);
    // prefer service subtotal if exists
    return Number(o?.subtotal ?? computed);
  }, [o?.id, o?.items, o?.subtotal]);

  if (!open) return null;

  const safeSetError = (m) => {
    setErr(m);
    onError?.(m);
  };

  const onChangeStatus = async (next) => {
    if (!o?.id) return;
    try {
      setSaving(true);
      setErr("");
      await setOrderStatus(o.id, next);
      onUpdated?.();
    } catch (e) {
      safeSetError(e?.message || "Operation failed.");
    } finally {
      setSaving(false);
    }
  };

  const onAddNote = async () => {
    if (!o?.id) return;
    try {
      setSaving(true);
      setErr("");
      await addOrderNote(o.id, note);
      setNote("");
      onUpdated?.();
    } catch (e) {
      safeSetError(e?.message || "Operation failed.");
    } finally {
      setSaving(false);
    }
  };

  const customerName = o?.customer?.name || "Guest";
  const customerEmail = o?.customer?.email || "—";
  const customerPhone = o?.customer?.phone || "—";
  const shippingText = o?.shippingAddressText || "—";
  const customerNote = o?.customerNote || "—";

  // ✅ DRAWER KONTENTİNİ PORTAL ÜÇÜN DƏYİŞƏNƏ YIĞIRIQ
  const drawerContent = (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      
      {/* Backdrop (Arxa plan qaraldıcısı) */}
      <div 
        className="absolute inset-0 bg-zinc-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />

      {/* Drawer Container (Sağdan gələn panel) */}
      <div className="relative w-full max-w-[520px] h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-300 ease-out">
        
        {/* --- HEADER --- */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-start gap-4">
            <div className="w-1.5 h-12 bg-accent shadow-[0_0_10px_rgba(212,244,88,0.4)]" />
            <div>
              <div className="font-mono text-[9px] text-zinc-500 dark:text-zinc-400 uppercase tracking-widest font-bold">
                Logistics // Order Detail
              </div>
              <div className="text-zinc-900 dark:text-white font-black italic uppercase tracking-tight text-xl mt-0.5">
                {o?.id ? String(o.id).slice(0, 14) : "Not Found"}
              </div>
              <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest mt-1">
                {o?.createdAt ? new Date(o.createdAt).toLocaleString() : ""}
              </div>
            </div>
          </div>

          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* --- ERROR BANNER --- */}
        {err && (
          <div className="m-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 flex items-center gap-3 text-red-600 dark:text-red-400 font-mono text-xs font-bold uppercase tracking-wide">
            <AlertTriangle size={16} />
            {err}
          </div>
        )}

        {/* --- BODY --- */}
        {!o ? (
          <div className="p-6 text-zinc-500 font-mono text-xs uppercase tracking-widest text-center mt-10">
            [ Order record not found in database ]
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">

            {/* STATUS SELECTOR */}
            <div className="space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold flex items-center gap-2">
                <div className="w-1 h-1 bg-accent" />
                Current Status
              </div>
              <select
                value={o.status}
                onChange={(e) => onChangeStatus(e.target.value)}
                disabled={saving}
                className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white px-4 py-3.5 font-mono text-xs font-bold uppercase tracking-widest focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all rounded-none disabled:opacity-50 cursor-pointer"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            {/* CUSTOMER INTEL */}
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-5 space-y-4 shadow-sm">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold border-b border-zinc-100 dark:border-zinc-800 pb-2">
                Customer Intel
              </div>
              <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400 space-y-2">
                <div className="flex justify-between"><span>Name</span><span className="text-zinc-900 dark:text-white font-bold">{customerName}</span></div>
                <div className="flex justify-between"><span>Email</span><span className="text-zinc-900 dark:text-white">{customerEmail}</span></div>
                <div className="flex justify-between"><span>Phone</span><span className="text-zinc-900 dark:text-white">{customerPhone}</span></div>
              </div>
            </div>

            {/* SHIPPING & NOTE */}
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-5 space-y-4 shadow-sm">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold border-b border-zinc-100 dark:border-zinc-800 pb-2">
                Logistics & Notes
              </div>
              <div className="text-zinc-600 dark:text-zinc-400 font-mono text-xs space-y-4">
                <div>
                  <div className="text-zinc-400 dark:text-zinc-500 text-[9px] uppercase tracking-widest mb-1">Target Address</div>
                  <div className="text-zinc-900 dark:text-white leading-relaxed">{shippingText}</div>
                </div>
                <div>
                  <div className="text-zinc-400 dark:text-zinc-500 text-[9px] uppercase tracking-widest mb-1">Customer Brief</div>
                  <div className="text-zinc-900 dark:text-white leading-relaxed border-l-2 border-zinc-200 dark:border-zinc-700 pl-3 italic">
                    {customerNote}
                  </div>
                </div>
              </div>
            </div>

            {/* TOTALS */}
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-5 space-y-3 shadow-sm">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-4">
                Financial Summary
              </div>
              <div className="flex justify-between font-mono text-xs text-zinc-500 dark:text-zinc-400">
                <span>Items Subtotal</span>
                <span className="text-zinc-900 dark:text-white">${Number(itemsTotal || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-mono text-xs text-zinc-500 dark:text-zinc-400">
                <span>Shipping Fee</span>
                <span className="text-zinc-900 dark:text-white">${Number(o.shipping || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-mono text-xs text-zinc-500 dark:text-zinc-400">
                <span>Tax</span>
                <span className="text-zinc-900 dark:text-white">${Number(o.tax || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-mono text-xs text-green-600 dark:text-accent">
                <span>Discount Applied</span>
                <span>-${Number(o.discount || 0).toFixed(2)}</span>
              </div>
              <div className="h-px bg-zinc-200 dark:bg-zinc-800 my-4" />
              <div className="flex justify-between font-mono text-sm text-zinc-900 dark:text-white font-black uppercase tracking-widest">
                <span>Total Value</span>
                <span>${Number(o.total || 0).toFixed(2)}</span>
              </div>
            </div>

            {/* INTERNAL NOTES (STAFF ONLY) */}
            <div className="space-y-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold flex items-center gap-2">
                <div className="w-1 h-1 bg-zinc-400" />
                Staff Intel (Internal)
              </div>
              
              <div className="flex gap-0 shadow-sm">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Record an internal log..."
                  className="flex-1 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 border-r-0 text-zinc-900 dark:text-white px-4 py-3 font-mono text-xs focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-colors rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                />
                <button
                  onClick={onAddNote}
                  disabled={saving || !note.trim()}
                  className="px-5 py-3 bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black font-black uppercase text-[10px] tracking-widest transition-all rounded-none disabled:opacity-50 flex items-center justify-center border border-accent"
                >
                  <Send size={14} />
                </button>
              </div>

              <div className="space-y-2 mt-4">
                {(o.notesInternal || []).length === 0 ? (
                  <div className="text-zinc-400 dark:text-zinc-600 font-mono text-[10px] uppercase tracking-widest border border-dashed border-zinc-200 dark:border-zinc-800 p-4 text-center">
                    No logs recorded.
                  </div>
                ) : (
                  (o.notesInternal || []).map((n) => (
                    <div key={n.id} className="border-l-2 border-accent bg-zinc-50 dark:bg-zinc-900/30 p-3 shadow-sm">
                      <div className="text-zinc-900 dark:text-zinc-300 font-mono text-xs">{n.text}</div>
                      <div className="text-zinc-400 dark:text-zinc-600 font-mono text-[9px] uppercase tracking-widest mt-2">
                        {new Date(n.createdAt || 0).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* INVENTORY ITEMS */}
            <div className="space-y-4 pb-10">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold flex items-center gap-2">
                <div className="w-1 h-1 bg-zinc-400" />
                Inventory Items
              </div>
              
              <div className="space-y-3">
                {(o.items || []).length === 0 ? (
                  <div className="text-zinc-400 dark:text-zinc-600 font-mono text-xs text-center p-4">No items linked to this order.</div>
                ) : (
                  (o.items || []).map((it, idx) => (
                    <div key={`${it.productId || "p"}_${idx}`} className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-3 flex gap-4 shadow-sm group hover:border-accent dark:hover:border-accent transition-colors">
                      <div className="w-14 h-14 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden flex-shrink-0">
                        {it.image ? (
                          <img src={it.image} alt="" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col justify-center">
                        <div className="text-zinc-900 dark:text-white font-bold text-sm truncate">{it.title || "Unknown Unit"}</div>
                        <div className="text-zinc-500 dark:text-zinc-400 font-mono text-[10px] uppercase tracking-widest mt-1">
                          QTY: {it.qty} • ${Number(it.price || 0).toFixed(2)}
                        </div>
                        {it.productId ? (
                          <div className="text-zinc-400 dark:text-zinc-600 font-mono text-[9px] uppercase tracking-widest mt-1">
                            ID: {String(it.productId).slice(0, 10)}
                          </div>
                        ) : null}
                      </div>
                      <div className="text-zinc-900 dark:text-white font-mono text-sm font-black flex items-center">
                        ${Number(it.lineTotal || 0).toFixed(2)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* --- FOOTER --- */}
        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end">
          <button onClick={onClose} className="px-8 py-4 font-bold uppercase text-xs tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
            Close Panel
          </button>
        </div>
        
      </div>
    </div>
  );

  // ✅ PORTAL İLƏ BODY-Ə GÖNDƏRİRİK (Sidebar-ın üstünə çıxır)
  return createPortal(drawerContent, document.body);
}