const defaultTheme = require("tailwindcss/defaultTheme");
const colors = require("tailwindcss/colors");
const {
  default: flattenColorPalette,
} = require("tailwindcss/lib/util/flattenColorPalette");

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  
  darkMode: "class", // ✅ Əla
  theme: {
    extend: {
      // 1. RƏNGLƏR (Burada dəyişiklik etdik) 👇
      colors: {
        // Bizim əsas rəngimiz
        'neon-green': '#D4F458', 
        'accent': '#D4F458',

        // --- YENİ: Semantic Colors (Light/Dark mode üçün) ---
        // Bu rənglər index.css faylından gələcək
        background: "var(--background)", // Arxa fon
        foreground: "var(--foreground)", // Əsas yazı rəngi
        card: "var(--card)",             // Kartların fonu
        "card-foreground": "var(--card-foreground)", // Kart yazısı
        border: "var(--border)",         // Çərçivələr
        input: "var(--input)",           // Inputlar
      },

      // 2. Animasiyalar (Səndəki kimi qalır)
      animation: {
        'pulse-slow': 'pulse 8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slow-zoom': 'zoom 20s infinite alternate',
        'in': 'fadeIn 0.5s ease-out',
        "meteor-effect": "meteor 5s linear infinite",
        pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shine: 'shine 1s linear infinite',
        gradient: 'gradient 3s ease infinite',
        sparkle: 'sparkle 1s ease-in-out infinite',
        fadeInOut: 'fadeInOut 3s ease-in-out infinite',
      },

      // 3. Keyframes (Səndəki kimi qalır)
      keyframes: {
        zoom: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.1)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        meteor: {
          "0%": { transform: "rotate(215deg) translateX(0)", opacity: "1" },
          "70%": { opacity: "1" },
          "100%": {
            transform: "rotate(215deg) translateX(-500px)",
            opacity: "0",
          },
        },
        pulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.5', transform: 'scale(1.05)' },
        },
        shine: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        gradient: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        sparkle: {
          '0%': { opacity: '0', transform: 'scale(0)' },
          '50%': { opacity: '1', transform: 'scale(1)' },
          '100%': { opacity: '0', transform: 'scale(0)' },
        },
        fadeInOut: {
          '0%': { opacity: '0' },
          '10%': { opacity: '1' },
          '90%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [
    addVariablesForColors,
  ],
};

function addVariablesForColors({ addBase, theme }) {
  let allColors = flattenColorPalette(theme("colors"));
  let newVars = Object.fromEntries(
    Object.entries(allColors).map(([key, val]) => [`--${key}`, val])
  );

  addBase({
    ":root": newVars,
  });
}