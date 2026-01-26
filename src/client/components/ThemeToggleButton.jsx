import React from "react";
import { Sun, Moon } from "lucide-react";
import { Button } from "@/shared/ui/shared/button";
import { usePreferences } from "@/client/providers/PreferencesProvider";
import { cx } from "@/client/features/store/lib/helpers";

export default function ThemeToggleButton({ className = "" }) {
  const { theme, toggleTheme } = usePreferences();

  return (
    <Button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className={cx(
        // Layout & Shape
        "h-10 w-10 p-0 rounded-full",
        // Premium Surface Styling (Glassmorphism + Semantic Tokens)
        "bg-card/70 dark:bg-card/60",
        "border border-border/60",
        "backdrop-blur-xl",
        "shadow-[0_4px_12px_rgba(0,0,0,0.05)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.2)]",
        // Interactive States
        "hover:bg-muted/80 hover:text-foreground",
        "transition-all duration-200 active:scale-95",
        // Default text color
        "text-muted-foreground",
        className
      )}
    >
      {theme === "dark" ? (
        <Moon size={18} className="text-foreground" />
      ) : (
        <Sun size={18} className="text-foreground" />
      )}
    </Button>
  );
}