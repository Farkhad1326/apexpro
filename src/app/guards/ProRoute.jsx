// src/app/guards/ProRoute.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import useMembership from "@/client/features/membership/model/useMembership";

export default function ProRoute({ children }) {
  const { user } = useAuth();
  const { isElite, loading } = useMembership();
  const location = useLocation();

  // Not logged in
  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  const role = user?.role || "USER";

  // Admin/Superadmin bypass (gating only for USER)
  if (role === "ADMIN" || role === "SUPERADMIN") {
    return children;
  }

  // ✅ Wait membership read (prevents false redirect on first render)
  if (loading) {
    return null; // istəsən burada loader göstərə bilərik
  }

  // USER + non-elite => membership paywall
  if (!isElite) {
    return <Navigate to="/membership" replace state={{ from: location }} />;
  }

  return children;
}
