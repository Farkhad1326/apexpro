import React from "react";
import { BrowserRouter } from "react-router-dom";

import { AuthProvider } from "@/client/features/auth/model/AuthContext";

import { PreferencesProvider } from "@/client/providers/PreferencesProvider";


import { RoutineProvider } from "@/client/model/RoutineContext";
import { ExerciseProvider } from "@/client/model/ExerciseContext";
import { PlanProvider } from "@/client/model/PlanContext";

import { TrackerProvider } from "@/client/features/dashboard/ProgressTracker/model/TrackerContext";
import { CartProvider } from "@/client/features/store/model/CartContext";
import { WishlistProvider } from "@/client/features/store/model/WishlistContext";


export const AppProviders = ({ children }) => {
  return (
    <BrowserRouter>
      <PreferencesProvider>
        <AuthProvider>
          <ExerciseProvider>
            <RoutineProvider>
              <PlanProvider>
                <TrackerProvider>
                  <CartProvider>
                    <WishlistProvider>
                      {children}
                    </WishlistProvider>
                  </CartProvider>
                </TrackerProvider>
              </PlanProvider>
            </RoutineProvider>
          </ExerciseProvider>
        </AuthProvider>
      </PreferencesProvider>
    </BrowserRouter>
  );
};
