import React from "react";
import { BrowserRouter } from "react-router-dom";

import { AuthProvider } from "@/client/features/auth/model/AuthContext";

import { CartProvider } from "@/client/features/store/model/CartContext";

import { RoutineProvider } from "@/client/model/RoutineContext";
import { ExerciseProvider } from "@/client/model/ExerciseContext";
import { PlanProvider } from "@/client/model/PlanContext";

import { TrackerProvider } from "@/client/features/dashboard/ProgressTracker/model/TrackerContext";

export const AppProviders = ({ children }) => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ExerciseProvider>
          <RoutineProvider>
            <PlanProvider>
              <CartProvider>
                <TrackerProvider>{children}</TrackerProvider>
              </CartProvider>
            </PlanProvider>
          </RoutineProvider>
        </ExerciseProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};
