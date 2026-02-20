// src/app/guards/ProGuard.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import useMembership from "@/client/features/membership/model/useMembership";
import PaywallCard from "@/client/features/membership/components/PaywallCard";

/**
 * ProGuard (component-level gating)
 * - USER + non-elite => redirect/paywall
 * - ADMIN/SUPERADMIN => bypass
 * - Not logged => /auth
 *
 * Props:
 * - mode: "paywall" | "redirect" (default: "paywall")
 * - title, description: PaywallCard text overrides
 */
export default function ProGuard({
  children,
  mode = "paywall",
  title,
  description,
}) {
  const { user } = useAuth();
  const { isElite, loading } = useMembership();
  const location = useLocation();

  // Not logged in
  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  const role = user?.role || "USER";

  // Admin/Superadmin bypass
  if (role === "ADMIN" || role === "SUPERADMIN") {
    return children;
  }

  // Wait membership read
  if (loading) {
    return null;
  }

  // USER + non-elite
  if (!isElite) {
    if (mode === "redirect") {
      return <Navigate to="/membership" replace state={{ from: location }} />;
    }

    return (
      <div className="px-6 py-8">
        <PaywallCard
          title={title}
          description={description}
          to="/membership"
          from={location}
        />
      </div>
    );
  }

  return children;
}
