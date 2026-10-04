// src/client/features/membership/model/useMembership.js
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/client/features/auth/model/AuthContext";

import {
  getMembership,
  isElite as svcIsElite,
  upgrade as svcUpgrade,
  cancel as svcCancel,
} from "@/client/features/membership/services/membershipService";

import { normalizeEmail } from "@/client/features/membership/model/membership.constants";

function getEmailFromUser(user) {
  // AuthContext-də email fərqli field-lərdə ola bilər
  return normalizeEmail(
    user?.email || user?.userEmail || user?.mail || user?.emailAddress || ""
  );
}

function normalizeMembership(m, email) {
  const obj = m && typeof m === "object" ? m : null;
  if (!obj) {
    return {
      email: email || "",
      status: "none",
      planId: null,
      tier: null,
      isElite: false,
      startedAt: null,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      canceledAt: null,
      createdAt: null,
      updatedAt: null,
    };
  }
  return {
    email: obj.email || email || "",
    status: obj.status || "none",
    planId: obj.planId || null,
    tier: obj.tier || null,
    isElite: Boolean(obj.isElite),
    startedAt: obj.startedAt || null,
    currentPeriodStart: obj.currentPeriodStart || null,
    currentPeriodEnd: obj.currentPeriodEnd || null,
    canceledAt: obj.canceledAt || null,
    createdAt: obj.createdAt || null,
    updatedAt: obj.updatedAt || null,
  };
}

export default function useMembership() {
  const { user } = useAuth();

  const email = useMemo(() => getEmailFromUser(user), [user]);

  const [loading, setLoading] = useState(Boolean(email));
  const [membership, setMembership] = useState(() =>
    normalizeMembership(null, email)
  );

  const refresh = useCallback(async () => {
    if (!email) {
      setMembership(normalizeMembership(null, ""));
      setLoading(false);
      return { membership: normalizeMembership(null, ""), isElite: false };
    }

    setLoading(true);
    try {
      const m = getMembership(email);
      const normalized = normalizeMembership(m, email);
      setMembership(normalized);
      return { membership: normalized, isElite: Boolean(normalized.isElite) };
    } finally {
      setLoading(false);
    }
  }, [email]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // başqa tabdan LS dəyişsə, sync olsun (membershipService LS yazırsa, bu işləyir)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onStorage = (e) => {
      if (!email) return;
      if (e?.storageArea !== localStorage) return;

      // membership key dəyişdisə sync
      // (key adını burada hardcode etmirik — refresh safest)
      refresh();
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [email, refresh]);

  const isElite = useMemo(() => {
    if (!email) return false;
    // state əsaslı (ən stabil)
    if (membership?.isElite) return true;
    // service check (backup)
    return svcIsElite(email);
  }, [email, membership]);

  const upgrade = useCallback(
    async (planId) => {
      if (!email) return null;

      // service sync-dir, amma async signature saxlayırıq
      const next = svcUpgrade({ email, planId });
      const normalized = normalizeMembership(next, email);
      setMembership(normalized);
      return normalized;
    },
    [email]
  );

  const cancel = useCallback(async () => {
    if (!email) return null;

    const next = svcCancel({ email });
    const normalized = normalizeMembership(next, email);
    setMembership(normalized);
    return normalized;
  }, [email]);

  return {
    // stable API
    isElite,
    membership,
    upgrade,
    cancel,
    refresh,

    // extra (safe)
    loading,
    email,
  };
}
