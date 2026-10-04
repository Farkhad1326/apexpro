import React, { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Guards
import ProtectedRoute from "@/app/guards/ProtectedRoute";
import ProGuard from "@/app/guards/ProGuard";

// Providers
import { BiometricsProvider } from "@/client/features/dashboard/biometrics/model/BiometricsContext";

// Layouts
import Layout from "@/app/layouts/Layout";
import DashboardLayout from "@/app/layouts/DashboardLayout";

// Public Pages
import Home from "@/client/pages/home/pages/Home";
import ExerciseLibrary from "@/client/pages/exercises/pages/ExerciseLibrary";
import RoutineBuilder from "@/client/pages/builder/pages/RoutineBuilder";
import FAQ from "@/client/pages/faq/pages/FAQ";
import NotFound from "@/client/pages/NotFound";

// BLOG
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
import AuthPage from "@/client/features/auth/pages/AuthPage";

// ASSESSMENT (The Hook)
import AssessmentFlow from "@/client/features/assessment/pages/AssessmentFlow";

// Dashboard
import DashboardHome from "@/client/features/dashboard/pages/Home";
import MyRoutines from "@/client/features/dashboard/my-routines/pages/MyRoutines";
import MyExercises from "@/client/features/dashboard/my-exercises/pages/MyExercises";
import DietPlan from "@/client/features/dashboard/nutrition/diet-plan/pages/DietPlan";
import ProgressTracker from "@/client/features/dashboard/progress-tracker/pages/TrackerHome";

// Dashboard Store
import DashboardStore from "@/client/features/dashboard/store/pages/DashboardStore";
import DashboardStoreProductDetail from "@/client/features/dashboard/store/pages/DashboardStoreProductDetail";

// ✅ YENİ: Bizim hazırladığımız Modular Settings Page
// (Fayl yolunu öz strukturuna görə yoxla, mən təklif etdiyim strukturla yazıram)
import SettingsPage from "@/client/pages/settings/pages/SettingsPage"; 

// Membership (Pricing)
import MembershipPage from "@/client/features/membership/pages/MembershipPage";
import UpgradeSuccess from "@/client/features/membership/pages/UpgradeSuccess";

// Admin
import AdminRoute from "@/app/guards/AdminRoute";
import AdminLayout from "@/app/layouts/AdminLayout";
import AdminHome from "@/admin/pages/AdminHome";
import RequirePerm from "@/app/guards/RequirePerm";
import { PERMS } from "@/app/guards/permissions";
import AdminUsers from "@/admin/pages/AdminUsers";
import AdminProducts from "@/admin/pages/AdminProducts";
import AdminOrders from "@/admin/pages/AdminOrders";
import AdminReviews from "@/admin/pages/AdminReviews";
import AdminExercises from "@/admin/pages/AdminExercises";
import AdminWorkouts from "@/admin/pages/AdminWorkouts";
import AdminBlog from "@/admin/pages/AdminBlog";
import AdminSettings from "@/admin/pages/AdminSettings";

function PlaceholderPage({ title }) {
  return (
    <div className="min-h-[60vh] px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm opacity-70">Bu səhifə hələ hazırlanmayıb.</p>
      </div>
    </div>
  );
}

const AboutUs = React.lazy(() =>
  import("@/client/features/company/pages/AboutUs").catch(() => ({
    default: () => <PlaceholderPage title="About Us" />,
  }))
);
const ContactUs = React.lazy(() =>
  import("@/client/features/company/pages/ContactUs").catch(() => ({
    default: () => <PlaceholderPage title="Contact Us" />,
  }))
);
const PrivacyPolicy = React.lazy(() =>
  import("@/client/features/legal/pages/PrivacyPolicy").catch(() => ({
    default: () => <PlaceholderPage title="Privacy Policy" />,
  }))
);
const TermsOfService = React.lazy(() =>
  import("@/client/features/legal/pages/TermsOfService").catch(() => ({
    default: () => <PlaceholderPage title="Terms of Service" />,
  }))
);
const RefundPolicy = React.lazy(() =>
  import("@/client/features/legal/pages/RefundPolicy").catch(() => ({
    default: () => <PlaceholderPage title="Refund Policy" />,
  }))
);

function RouteFallback() {
  return <div className="min-h-[40vh] px-6 py-10 text-sm opacity-70">Loading…</div>;
}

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
        <Route path="faq" element={<FAQ />} />
        <Route path="store" element={<Store />} />
        <Route path="store/product/:slug" element={<ProductDetail />} />
        <Route path="store/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="store/order-confirmation/:orderId" element={<OrderConfirmation />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:id" element={<BlogPost />} />
        <Route path="auth" element={<AuthPage />} />
        <Route path="assessment" element={<AssessmentFlow />} />

        {/* ✅ SETTINGS - Navbar Dropdown-dan gələn keçid üçün (Qorunur) */}
        <Route 
          path="settings" 
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          } 
        />

        {/* Support/Company/Legal */}
        <Route path="about" element={<Suspense fallback={<RouteFallback />}><AboutUs /></Suspense>} />
        <Route path="contact" element={<Suspense fallback={<RouteFallback />}><ContactUs /></Suspense>} />
        <Route path="privacy" element={<Suspense fallback={<RouteFallback />}><PrivacyPolicy /></Suspense>} />
        <Route path="terms" element={<Suspense fallback={<RouteFallback />}><TermsOfService /></Suspense>} />
        <Route path="refund" element={<Suspense fallback={<RouteFallback />}><RefundPolicy /></Suspense>} />

        {/* Membership / Pricing */}
        <Route path="membership" element={<MembershipPage />} />
        <Route path="membership/success" element={<UpgradeSuccess />} />

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* ================= DASHBOARD ZONE ================= */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <BiometricsProvider>
              <DashboardLayout />
            </BiometricsProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardHome />} />
        <Route path="routines" element={<MyRoutines />} />
        <Route path="exercises" element={<MyExercises />} />

        <Route path="diet"
          element={
            <ProGuard featureName="Tactical Diet Plan">
              <DietPlan />
            </ProGuard>
          }
        />
        <Route path="progress" 
          element={
            <ProGuard featureName="Performance Tracker">
              <ProgressTracker />
            </ProGuard>
          } 
        />

        <Route path="store" element={<DashboardStore />} />
        <Route path="store/product/:slug" element={<DashboardStoreProductDetail />} />
        <Route path="store/checkout" element={<Checkout />} />
        
        {/* Dashboard daxilindəki settings keçidini də bizim yeni səhifəyə bağlayırıq */}
        <Route path="settings" element={<SettingsPage />} />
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
        <Route path="store/products" element={<RequirePerm perm={PERMS.STORE_PRODUCTS_READ}><AdminProducts /></RequirePerm>} />
        <Route path="store/orders" element={<RequirePerm perm={PERMS.STORE_ORDERS_READ}><AdminOrders /></RequirePerm>} />
        <Route path="store/reviews" element={<RequirePerm perm={PERMS.STORE_REVIEWS_MODERATE}><AdminReviews /></RequirePerm>} />
        <Route path="exercises" element={<RequirePerm perm={PERMS.EXERCISES_READ}><AdminExercises /></RequirePerm>} />
        <Route path="workouts" element={<RequirePerm perm={PERMS.WORKOUTS_READ}><AdminWorkouts /></RequirePerm>} />
        <Route path="users" element={<RequirePerm perm={PERMS.USERS_MANAGE}><AdminUsers /></RequirePerm>} />
        <Route path="blog" element={<RequirePerm perm={PERMS.BLOG_READ}><AdminBlog /></RequirePerm>} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to="/admin/overview" replace />} />
      </Route>
    </Routes>
  );
}