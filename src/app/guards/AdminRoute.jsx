import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/client/features/auth/model/AuthContext";

const isAdmin = (user) => {
  const role = String(user?.role ?? "").toUpperCase();
  return role === "ADMIN" || role === "SUPERADMIN";
};

const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!isAdmin(user)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default AdminRoute;
