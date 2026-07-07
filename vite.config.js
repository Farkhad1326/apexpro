/* eslint-disable */
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // 1. Kök qovluq (Standart)
      "@": path.resolve(__dirname, "./src"),

      // 2. Yeni Struktur üçün Xüsusi Aliaslar
      "@client": path.resolve(__dirname, "./src/client"),
      "@admin": path.resolve(__dirname, "./src/admin"),
      "@shared": path.resolve(__dirname, "./src/shared"),
      "@app": path.resolve(__dirname, "./src/app"),
      
      // 3. Ən çox işlənən yer üçün qısa yol (Optional)
      "@features": path.resolve(__dirname, "./src/client/features"),
    },
  },
})