import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Globe, Check } from "lucide-react";

import { Button } from "@/shared/ui/shared/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/shared/ui/shared/dropdown-menu";

const LANGS = [
  { code: "en", label: "English" },
  { code: "az", label: "Azərbaycanca" },
];

const LS_LANG_KEY = "apexpro.lang";

export default function LanguageDropdown({ align = "end" }) {
  const { i18n, t } = useTranslation();

  const current = (i18n.resolvedLanguage || i18n.language || "en").split("-")[0];

  const langs = useMemo(() => LANGS, []);

  const changeLanguage = async (code) => {
    const next = String(code || "").trim();
    if (!next || next === current) return;

    // Persist first (fast + reliable)
    try {
      localStorage.setItem(LS_LANG_KEY, next);
    } catch {}

    // Update html lang attribute
    try {
      document.documentElement.setAttribute("lang", next);
    } catch {}

    // Then switch i18n
    await i18n.changeLanguage(next);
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