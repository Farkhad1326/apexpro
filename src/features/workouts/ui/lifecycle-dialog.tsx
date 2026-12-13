"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(", ");

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((el) => !el.hidden && el.getAttribute("aria-hidden") !== "true");
}

export type AlertDialogPanelProps = Readonly<{
  open: boolean;
  titleId: string;
  descriptionId: string;
  title: string;
  busy?: boolean;
  focusKey?: string | number;
  onClose: () => void;
  triggerRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}>;

/**
 * Accessible alertdialog overlay with initial focus placement, Tab/Shift+Tab
 * focus trapping, busy-guarded Escape dismissal, and trigger focus restoration.
 */
export function AlertDialogPanel({
  open,
  titleId,
  descriptionId,
  title,
  busy = false,
  focusKey,
  onClose,
  triggerRef,
  children,
}: AlertDialogPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const lastFocusKeyRef = useRef<string | number | undefined>(focusKey);
  const busyRef = useRef(busy);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const restoreTarget =
      triggerRef?.current ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    previousFocusRef.current = restoreTarget;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!busyRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = focusableElements(panelRef.current);
      if (items.length === 0) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !panelRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panelRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (restoreTarget && restoreTarget.isConnected) {
        restoreTarget.focus();
      }
      previousFocusRef.current = null;
    };
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open) {
      lastFocusKeyRef.current = focusKey;
      return;
    }
    const stepChanged = lastFocusKeyRef.current !== focusKey;
    lastFocusKeyRef.current = focusKey;
    const panel = panelRef.current;
    if (!panel) return;
    if (stepChanged || !panel.contains(document.activeElement)) {
      const items = focusableElements(panel);
      if (items[0]) items[0].focus();
      else panel.focus();
    }
  }, [open, focusKey]);

  if (!open) return null;

  return (
    <div
      data-slot="alert-dialog-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={panelRef}
        data-slot="alert-dialog-panel"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={busy || undefined}
        tabIndex={-1}
        className="w-full max-w-lg space-y-5 rounded-xl border border-border-strong bg-surface-overlay p-5 text-foreground shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-6"
      >
        <h2
          id={titleId}
          className="font-display text-lg font-semibold tracking-[-0.015em] text-foreground"
        >
          {title}
        </h2>
        <div id={descriptionId} className="space-y-4 text-sm leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}
