"use client";

export const transitionChannel = "apexpro-auth-transition";
export const transitionCookie = "apexpro-auth-change";
export function authEpoch() {
  return (
    document.cookie
      .split("; ")
      .find((value) => value.startsWith(`${transitionCookie}=`)) ?? ""
  );
}
function signal() {
  window.dispatchEvent(new Event(transitionChannel));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(transitionChannel);
    channel.postMessage("invalidate");
    channel.close();
  }
}
/** Future auth UI should use this wrapper; signals carry no account data. */
export async function authFetch(url: string, init: RequestInit) {
  signal();
  try {
    return await fetch(url, { ...init, cache: "no-store" });
  } finally {
    signal();
  }
}
