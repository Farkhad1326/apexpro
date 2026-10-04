// src/admin/guards/RequirePerm.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/client/features/auth/model/AuthContext";
import { can } from "./permissions";

/**
 * RequirePerm
 * - user yoxdursa -> /auth (state.from ilə)
 * - permission yoxdursa -> fallback route
 */
export default function RequirePerm({
  perm,
  children,
  fallbackTo = "/admin/overview",
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!perm) {
    return <Navigate to={fallbackTo} replace />;
  }

  if (!can(user, perm)) {
    return <Navigate to={fallbackTo} replace />;
  }

  return children;
}
