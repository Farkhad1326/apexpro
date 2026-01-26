import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx"; // Və ya ./shared/App.jsx
import { AppProviders } from "@/app/providers/AppProviders"; // Yeni faylımız
import { Toaster } from "react-hot-toast";
import "@/shared/assets/styles/global.css";
import "@/i18n";


ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppProviders>
      <App />
      <Toaster position="top-right" />
    </AppProviders>
  </React.StrictMode>
);