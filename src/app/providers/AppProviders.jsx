import React from "react";
import { BrowserRouter } from "react-router-dom";

import { AuthProvider } from "@/client/features/auth/model/AuthContext";

import { PreferencesProvider } from "@/app/providers/PreferencesProvider";


import { RoutineProvider } from "@/app/providers/RoutineContext";
import { ExerciseProvider } from "@/app/providers/ExerciseContext";
import { PlanProvider } from "@/app/providers/PlanContext";

import { TrackerProvider } from "@/client/features/dashboard/progress-tracker/model/TrackerContext";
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
