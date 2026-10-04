import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/client/features/auth/model/AuthContext";

const AdminRoutes = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null; // provider artıq children-i loading bitəndən sonra göstərir, amma safety

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  const role = user?.role;
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default AdminRoutes;
