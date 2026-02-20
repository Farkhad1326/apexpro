import React, { Suspense } from "react";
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

// ✅ BLOG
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

// Dashboard Settings
import DashboardSettings from "@/client/features/dashboard/settings/pages/Settings";

// Admin
import AdminRoute from "@/app/guards/AdminRoute";
import AdminLayout from "@/admin/layouts/AdminLayout";
import AdminHome from "@/admin/pages/AdminHome";

import RequirePerm from "@/admin/guards/RequirePerm";
import { PERMS } from "@/admin/guards/permissions";
import AdminUsers from "@/admin/pages/AdminUsers";
import AdminProducts from "@/admin/pages/AdminProducts";
import AdminOrders from "@/admin/pages/AdminOrders";
import AdminReviews from "@/admin/pages/AdminReviews";
import AdminExercises from "@/admin/pages/AdminExercises";
import AdminWorkouts from "@/admin/pages/AdminWorkouts";
import AdminBlog from "@/admin/pages/AdminBlog";
import AdminSettings from "@/admin/pages/AdminSettings";

/* ------------------------------------------------------------------ */
/* NEW: Company/Legal pages (safe lazy import with fallback)            */
/* ------------------------------------------------------------------ */



// ProRoute

import ProRoute from "@/app/guards/ProRoute";
import MembershipPage from "@/client/features/membership/pages/MembershipPage";
import UpgradeSuccess from "@/client/features/membership/pages/UpgradeSuccess";


const FEATURE_PAGES = import.meta.glob("/src/client/features/**/pages/*.jsx");

function PlaceholderPage({ title }) {
  return (
    <div className="min-h-[60vh] px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm opacity-70">
          Bu səhifə hələ hazırlanmayıb. Sonra real kontent əlavə olunacaq.
        </p>
      </div>
    </div>
  );
}

function lazyFeaturePage(absPath, title) {
  return React.lazy(() => {
    const loader = FEATURE_PAGES[absPath];
    if (loader) return loader();
    return Promise.resolve({
      default: () => <PlaceholderPage title={title} />,
    });
  });
}

const AboutUs = lazyFeaturePage(
  "/src/client/features/company/pages/AboutUs.jsx",
  "About Us"
);

const ContactUs = lazyFeaturePage(
  "/src/client/features/company/pages/ContactUs.jsx",
  "Contact Us"
);

const PrivacyPolicy = lazyFeaturePage(
  "/src/client/features/legal/pages/PrivacyPolicy.jsx",
  "Privacy Policy"
);

const TermsOfService = lazyFeaturePage(
  "/src/client/features/legal/pages/TermsOfService.jsx",
  "Terms of Service"
);

const RefundPolicy = lazyFeaturePage(
  "/src/client/features/legal/pages/RefundPolicy.jsx",
  "Refund Policy"
);

function RouteFallback() {
  return (
    <div className="min-h-[40vh] px-6 py-10">
      <p className="text-sm opacity-70">Loading…</p>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* ================= PUBLIC ZONE ================= */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />

        {/* Core */}
        <Route path="workouts" element={<BrowseWorkouts />} />
        <Route path="workouts/:id" element={<WorkoutDetail />} />
        <Route path="exercises" element={<ExerciseLibrary />} />
        <Route path="builder" element={<RoutineBuilder />} />
        <Route path="faq" element={<FAQ />} />

        {/* Public Store */}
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
        <Route
          path="store/order-confirmation/:orderId"
          element={<OrderConfirmation />}
        />

        {/* Blog */}
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:id" element={<BlogPost />} />

        {/* Auth */}
        <Route path="auth" element={<AuthPage />} />

        {/* ✅ NEW: Support/Company */}
        <Route
          path="about"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AboutUs />
            </Suspense>
          }
        />
        <Route
          path="contact"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ContactUs />
            </Suspense>
          }
        />

        {/* ✅ NEW: Legal */}
        <Route
          path="privacy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PrivacyPolicy />
            </Suspense>
          }
        />
        <Route
          path="terms"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TermsOfService />
            </Suspense>
          }
        />
        <Route
          path="refund"
          element={
            <Suspense fallback={<RouteFallback />}>
              <RefundPolicy />
            </Suspense>
          }
        />

        <Route path="*" element={<NotFound />} />



        <Route path="membership" element={<MembershipPage />} />
        <Route path="membership/success" element={<UpgradeSuccess />} />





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

        <Route path="diet"
          element={
            <ProRoute>
              <DietPlan />
            </ProRoute>
          }
        />
        <Route path="progress" element={
          <ProRoute>
            <ProgressTracker />
          </ProRoute>} />

        <Route path="store" element={<DashboardStore />} />
        <Route path="store/product/:slug" element={<DashboardStoreProductDetail />} />
        <Route path="store/checkout" element={<Checkout />} />

        <Route path="settings" element={<DashboardSettings />} />
      </Route>

      {/* ================= ADMIN ZONE ================= */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<AdminHome />} />

        <Route
          path="store/products"
          element={
            <RequirePerm perm={PERMS.STORE_PRODUCTS_READ}>
              <AdminProducts />
            </RequirePerm>
          }
        />

        <Route
          path="store/orders"
          element={
            <RequirePerm perm={PERMS.STORE_ORDERS_READ}>
              <AdminOrders />
            </RequirePerm>
          }
        />

        <Route
          path="store/reviews"
          element={
            <RequirePerm perm={PERMS.STORE_REVIEWS_MODERATE}>
              <AdminReviews />
            </RequirePerm>
          }
        />

        <Route
          path="exercises"
          element={
            <RequirePerm perm={PERMS.EXERCISES_READ}>
              <AdminExercises />
            </RequirePerm>
          }
        />

        <Route
          path="workouts"
          element={
            <RequirePerm perm={PERMS.WORKOUTS_READ}>
              <AdminWorkouts />
            </RequirePerm>
          }
        />

        <Route
          path="users"
          element={
            <RequirePerm perm={PERMS.USERS_MANAGE}>
              <AdminUsers />
            </RequirePerm>
          }
        />

        <Route
          path="blog"
          element={
            <RequirePerm perm={PERMS.BLOG_READ}>
              <AdminBlog />
            </RequirePerm>
          }
        />

        <Route path="settings" element={<AdminSettings />} />

        <Route path="*" element={<Navigate to="/admin/overview" replace />} />









      </Route>
    </Routes>
  );
}
