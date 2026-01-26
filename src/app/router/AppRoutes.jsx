import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Guards
import ProtectedRoute from "@/app/guards/ProtectedRoute";

// Layouts
import Layout from "@/app/layouts/Layout";
import DashboardLayout from "@/app/layouts/DashboardLayout";

// Public Pages
import Home from "@/client/pages/home/Home";
import ExerciseLibrary from "@/client/pages/exercises/pages/ExerciseLibrary";
import RoutineBuilder from "@/client/pages/builder/RoutineBuilder";
import FAQ from "@/client/pages/FAQsec/FAQ";
import NotFound from "@/client/pages/NotFound";

// ✅ NEW BLOG SYSTEM (STRUCTURE REFORMED)
import Blog from "@/client/pages/blog/pages/Blog";
import BlogPost from "@/client/pages/blog/pages/BlogPost";

// Workouts
import BrowseWorkouts from "@/client/features/workouts/pages/BrowseWorkouts";
import WorkoutDetail from "@/client/features/workouts/pages/WorkoutDetail";

// Store (PUBLIC)
import Store from "@/client/features/store/pages/Store";
import ProductDetail from "@/client/features/store/pages/ProductDetail";
import Checkout from "@/client/features/store/pages/Checkout";
import OrderConfirmation from "@/client/features/store/pages/OrderConfirmation";

// Auth
import AuthPage from "@/client/features/auth/AuthPage";

// Dashboard
import DashboardHome from "@/client/features/dashboard/Home";
import MyRoutines from "@/client/features/dashboard/MyRoutines";
import MyExercises from "@/client/features/dashboard/MyExercises";
import DietPlan from "@/client/features/dashboard/nutrition/DietPlan/index";
import ProgressTracker from "@/client/features/dashboard/ProgressTracker/pages/TrackerHome";

// Dashboard Store
import DashboardStore from "@/client/features/dashboard/store/pages/DashboardStore";
import DashboardStoreProductDetail from "@/client/features/dashboard/store/pages/DashboardStoreProductDetail";

export default function AppRoutes() {
  return (
    <Routes>
      {/* ================= PUBLIC ZONE ================= */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="workouts" element={<BrowseWorkouts />} />
        <Route path="workouts/:id" element={<WorkoutDetail />} />
        <Route path="exercises" element={<ExerciseLibrary />} />
        <Route path="builder" element={<RoutineBuilder />} />

        {/* PUBLIC STORE */}
        <Route path="store" element={<Store />} />
        <Route path="store/product/:slug" element={<ProductDetail />} />
        <Route
          path="store/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route path="store/order-confirmation/:orderId" element={<OrderConfirmation />} />

        {/* ✅ BLOG REFORMED ROUTES */}
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:id" element={<BlogPost />} />

        <Route path="faq" element={<FAQ />} />
        <Route path="auth" element={<AuthPage />} />

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* ================= DASHBOARD ZONE ================= */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardHome />} />
        <Route path="routines" element={<MyRoutines />} />
        <Route path="exercises" element={<MyExercises />} />
        <Route path="diet" element={<DietPlan />} />
        <Route path="progress" element={<ProgressTracker />} />

        <Route path="store" element={<DashboardStore />} />
        <Route path="store/product/:slug" element={<DashboardStoreProductDetail />} />
        <Route path="store/checkout" element={<Checkout />} />
      </Route>

      {/* PROFILE REDIRECT */}
      <Route path="/profile" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}