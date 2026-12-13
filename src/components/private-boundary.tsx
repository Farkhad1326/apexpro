"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import {
  authEpoch,
  isAuthRedirectPending,
  transitionChannel,
} from "@/lib/auth-transition";

/** Private content starts concealed, including cached RSC/history restorations.
 * A full document reload discards the router and drafts when context changes. */
export function PrivateBoundary({
  context,
  loadingLabel = "Verifying private session",
  children,
}: {
  context: string;
  loadingLabel?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const skeletonRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    const node = ref.current!;
    const skeleton = skeletonRef.current;
    let disposed = false;
    let sequence = 0;
    let pending = false;
    let epoch = authEpoch();
    const resource = window.location.pathname + window.location.search;
    const conceal = () => {
      node.hidden = true;
      node.inert = true;
      if (skeleton) skeleton.hidden = false;
    };
    const reload = (invalidated = false) => {
      // Only an authoritative context mismatch permits discarding dirty drafts
      // without a prompt. Concealment during validation/history is temporary.
      conceal();
      if (isAuthRedirectPending()) return;
      if (invalidated) node.dataset.privateInvalidated = "true";
      window.location.reload();
      // A native dirty-editor prompt may cancel an ordinary history reload.
      // Revalidate before restoring interaction instead of leaving it concealed.
      if (!invalidated) void validate();
    };
    const validate = async () => {
      conceal();
      if (pending || disposed || node.dataset.privateInvalidated === "true")
        return;
      pending = true;
      const request = ++sequence;
      const started = authEpoch();
      try {
        const response = await fetch("/api/private-context", {
          method: "POST",
          body: context,
          cache: "no-store",
          credentials: "same-origin",
        });
        if (disposed || request !== sequence) return;
        if (response.status === 409) {
          reload(true);
          return;
        }
        if (
          response.status !== 204 ||
          started !== authEpoch() ||
          document.visibilityState === "hidden" ||
          isAuthRedirectPending()
        )
          return;
        epoch = started;
        if (skeleton) skeleton.hidden = true;
        node.inert = false;
        node.hidden = false;
      } catch {
        /* Fail closed; a focus/reload can retry. */
      } finally {
        pending = false;
        if (
          !disposed &&
          request !== sequence &&
          document.visibilityState !== "hidden"
        )
          void validate();
      }
    };
    const suspend = () => {
      ++sequence;
      conceal();
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") suspend();
      else void validate();
    };
    const interact = (event: Event) => {
      if (node.hidden || epoch !== authEpoch()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        void validate();
      }
    };
    const signal = () => {
      void validate();
    };
    const restored = () => {
      void validate();
    };
    const history = () => {
      // Hash-only navigation includes validation/skip links. Keep their focus
      // behavior; different private routes or auth epochs need a document reset.
      if (
        resource !== window.location.pathname + window.location.search ||
        epoch !== authEpoch()
      )
        reload();
    };
    const channel =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(transitionChannel);
    if (channel) channel.onmessage = signal;
    window.addEventListener(transitionChannel, signal);
    window.addEventListener("focus", signal);
    window.addEventListener("pageshow", restored);
    window.addEventListener("pagehide", suspend);
    window.addEventListener("popstate", history);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("freeze", suspend);
    document.addEventListener("resume", signal);
    node.addEventListener("click", interact, true);
    node.addEventListener("submit", interact, true);
    node.addEventListener("keydown", interact, true);
    const interval = window.setInterval(() => {
      if (epoch !== authEpoch()) void validate();
    }, 250);
    void validate();
    return () => {
      disposed = true;
      suspend();
      channel?.close();
      clearInterval(interval);
      window.removeEventListener(transitionChannel, signal);
      window.removeEventListener("focus", signal);
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("pagehide", suspend);
      window.removeEventListener("popstate", history);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("freeze", suspend);
      document.removeEventListener("resume", signal);
      node.removeEventListener("click", interact, true);
      node.removeEventListener("submit", interact, true);
      node.removeEventListener("keydown", interact, true);
    };
  }, [context, pathname, search]);
  return (
    <>
      <div
        ref={skeletonRef}
        aria-busy="true"
        data-private-skeleton=""
        className="space-y-6"
      >
        <span className="sr-only">{loadingLabel}</span>
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-28 rounded-full" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
          <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-2/3" />
          </div>
        </div>
      </div>
      <div
        ref={ref}
        hidden
        inert
        data-private-content=""
        data-private-boundary=""
      >
        {children}
      </div>
    </>
  );
}
