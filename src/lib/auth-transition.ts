"use client";

export const transitionChannel = "apexpro-auth-transition";
export const transitionCookie = "apexpro-auth-change";
const AUTH_REDIRECT_FALLBACK_MS = 5_000;

let pendingAuthRedirect = false;
let pendingAuthRedirectTimer: ReturnType<typeof setTimeout> | null = null;

function clearAuthRedirectTimer(): void {
  if (pendingAuthRedirectTimer !== null) {
    clearTimeout(pendingAuthRedirectTimer);
    pendingAuthRedirectTimer = null;
  }
}

/**
 * Marks an intentional same-tab full-document auth redirect as pending so
 * PrivateBoundary conceals private content immediately without hijacking
 * window.location.assign via window.location.reload. A short fallback timer
 * restores normal fail-closed validation if navigation does not occur.
 */
export function beginAuthRedirect(
  fallbackMs = AUTH_REDIRECT_FALLBACK_MS,
): void {
  pendingAuthRedirect = true;
  clearAuthRedirectTimer();
  pendingAuthRedirectTimer = setTimeout(() => {
    pendingAuthRedirect = false;
    pendingAuthRedirectTimer = null;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(transitionChannel));
    }
  }, fallbackMs);
}

export function clearAuthRedirect(): void {
  const wasPending = pendingAuthRedirect;
  pendingAuthRedirect = false;
  clearAuthRedirectTimer();
  if (wasPending && typeof window !== "undefined") {
    window.dispatchEvent(new Event(transitionChannel));
  }
}

export function isAuthRedirectPending(): boolean {
  return pendingAuthRedirect;
}

export function authEpoch() {
  return (
    document.cookie
      .split("; ")
      .find((value) => value.startsWith(`${transitionCookie}=`)) ?? ""
  );
}
export function broadcastAuthTransition() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(transitionChannel));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(transitionChannel);
    channel.postMessage("invalidate");
    channel.close();
  }
}
/** Future auth UI should use this wrapper; signals carry no account data. */
export async function authFetch(url: string, init: RequestInit) {
  broadcastAuthTransition();
  try {
    return await fetch(url, {
      credentials: "same-origin",
      ...init,
      cache: "no-store",
    });
  } finally {
    broadcastAuthTransition();
  }
}
