import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Auth Imports
import { AuthProvider } from './features/auth/model/AuthContext';
import ProtectedRoute from './features/auth/ProtectedRoute';

// Public Layouts & Pages
import Layout from './components/layout/Layout';
import Home from './pages/home/Home';
import BrowseWorkouts from './features/workouts/pages/BrowseWorkouts';
import WorkoutDetail from './features/workouts/pages/WorkoutDetail';
import ExerciseLibrary from './client/pages/exercises/ExerciseLibrary';
import RoutineBuilder from './pages/builder/RoutineBuilder';
import Store from './features/store/Store';
import ProductDetail from './features/store/ProductDetail';
import Checkout from './features/store/Checkout';
import OrderConfirmation from './features/store/OrderConfirmation';
import Blog from './client/pages/blog/Blog';
import FAQ from './client/pages/FAQsec/FAQ';
import AuthPage from './features/auth/AuthPage';
import NotFound from './pages/NotFound';

// --- DASHBOARD SİSTEMİ ---
import DashboardLayout from './components/layout/DashboardLayout';

// =========================================================
// 🔴 DİQQƏT: BURADA YOLLARI DÜZƏLTDİM
// =========================================================

// 1. KÖHNƏLƏR (Bunlar hələ də 'pages' qovluğundadır)
import DashboardHome from './pages/dashboard/Home'; 
import MyRoutines from './features/workouts/MyRoutines';   // <-- DÜZƏLDİ
import MyExercises from './features/workouts/MyExercises'; // <-- DÜZƏLDİ

// 2. YENİLƏR (Bunları bayaq 'src/dashboard' içində yaratdıq)
// Əgər xəta versə, deməli bunları da 'pages' içinə atmısan. 
// O zaman başındakı './' yerinə './pages/' yaz.
import DietPlan from './features/nutrition/DietPlan/index';         
import ProgressTracker from './pages/dashboard/ProgressTracker/index'; 

function App() {
  return (
    
      <Routes>
        
        {/* PUBLIC ZONE */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="workouts" element={<BrowseWorkouts />} />
          <Route path="workouts/:id" element={<WorkoutDetail />} />
          <Route path="exercises" element={<ExerciseLibrary />} />
          <Route path="builder" element={<RoutineBuilder />} />
          <Route path="store" element={<Store />} />
          <Route path="store/product/:slug" element={<ProductDetail />} />
          <Route path="store/checkout" element={<Checkout />} />
          <Route path="store/order-confirmation/:orderId" element={<OrderConfirmation />} />
          <Route path="blog" element={<Blog />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="auth" element={<AuthPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* DASHBOARD ZONE */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
            <Route index element={<DashboardHome />} />
            
            {/* Routines Database */}
            <Route path="routines" element={<MyRoutines />} />
            
            {/* Exercises Database */}
            <Route path="exercises" element={<MyExercises />} />
            
            {/* Yeni Səhifələr */}
            <Route path="diet" element={<DietPlan />} />
            <Route path="progress" element={<ProgressTracker />} />

        </Route>

        <Route path="/profile" element={<Navigate to="/dashboard" replace />} />

      </Routes>
    
  );
}

export default App;