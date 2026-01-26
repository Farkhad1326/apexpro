import React from "react";
import { Globe } from "lucide-react";
import { Button } from "@/shared/ui/shared/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/shared/dropdown-menu";
import { usePreferences } from "@/client/providers/PreferencesProvider";
import { cx } from "@/client/features/store/lib/helpers";

export default function LanguageDropdown({ className = "" }) {
  const { language, setLanguage } = usePreferences();

  const items = [
    { code: "en", label: "EN" },
    { code: "az", label: "AZ" },
    { code: "tr", label: "TR" },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          className={cx(
            // Layout
            "h-10 rounded-full px-4 gap-2",
            // Premium Surface Styling
            "bg-card/70 dark:bg-card/60",
            "border border-border/60",
            "backdrop-blur-xl",
            "shadow-[0_4px_12px_rgba(0,0,0,0.05)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.2)]",
            // Interactive States
            "hover:bg-muted/80 hover:text-foreground",
            "transition-all duration-200 active:scale-95",
            // Typography
            "text-muted-foreground",
            className
          )}
        >
          <Globe size={16} className="text-current" />
          <span className="text-xs font-black text-foreground uppercase tracking-wider">
            {language}
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className={cx(
          // Premium Dropdown Surface
          "min-w-[120px] p-1 rounded-xl",
          "bg-card/90 dark:bg-card/80 backdrop-blur-2xl",
          "border border-border/60",
          "shadow-[0_10px_30px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
        )}
        side="bottom"
        align="end"
        sideOffset={8}
      >
        {items.map((it) => (
          <DropdownMenuItem
            key={it.code}
            onClick={() => setLanguage(it.code)}
            className={cx(
              "cursor-pointer rounded-lg px-3 py-2.5 my-0.5 text-sm font-medium transition-colors duration-200",
              "focus:bg-muted/50 focus:text-foreground outline-none",
              language === it.code
                ? "text-accent bg-accent/10 font-bold"
                : "text-foreground/70 hover:text-foreground"
            )}
          >
            {it.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}