import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Globe, Check } from "lucide-react";

import { usePreferences } from "@/app/providers/PreferencesProvider";
import { Button } from "@/shared/ui/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/shared/ui/shadcn/dropdown-menu";

const LANGS = [
  { code: "en", label: "English" },
  { code: "az", label: "Azərbaycanca" },
];

export default function LanguageDropdown({ align = "end" }) {
  const { t } = useTranslation();
  const { language: current, setLanguage } = usePreferences();

  const langs = useMemo(() => LANGS, []);

  const changeLanguage = (code) => {
    const next = String(code || "").trim();
    if (!next || next === current) return;
    setLanguage(next);
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-full"
          aria-label={t("navbar.language", "Language")}
        >
          <Globe size={18} />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        sideOffset={8}
        // ✅ CRITICAL: overlay (z-[120]) üstündə görünsün deyə
        className="z-[300] min-w-[170px]"
      >
        {langs.map((l) => (
          <DropdownMenuItem
            key={l.code}
            // ✅ Radix üçün ən stabil yol: onSelect
            onSelect={(e) => {
              e.preventDefault();
              changeLanguage(l.code);
            }}
            className="flex items-center justify-between"
          >
            <span>{l.label}</span>
            {current === l.code ? <Check size={16} /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}