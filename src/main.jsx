import React from "react";
import ReactDOM from "react-dom/client";
import App from "@/app/App"; // Və ya ./shared/App.jsx
import { AppProviders } from "@/app/providers/AppProviders"; // Yeni faylımız
import { Toaster } from "react-hot-toast";
import "@/shared/assets/styles/global.css";
import "@/i18n";
import { ThemeProvider } from "next-themes"; 


ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppProviders>
      <ThemeProvider attribute="class">
        <App />
      </ThemeProvider>
      <Toaster position="top-right" />
    </AppProviders>
  </React.StrictMode>
);