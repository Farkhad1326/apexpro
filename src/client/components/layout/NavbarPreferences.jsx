import { Globe, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/app/providers/PreferencesProvider";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/shared/ui/shadcn/dropdown-menu";

export default function NavbarPreferences({ onOpen }) {
  const { t } = useTranslation();
  const { theme, setTheme, language, setLanguage } = usePreferences();
  return (
    <DropdownMenu modal={false} onOpenChange={(open) => { if (open) onOpen(); }}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="apex-icon-button" aria-label={t("navbar.preferences")} title={t("navbar.preferences")}><SlidersHorizontal size={18} aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={16} collisionPadding={16} className="apex-utility-menu">
        <DropdownMenuLabel>{t("navbar.appearance")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light"><Sun size={16} aria-hidden="true" />{t("navbar.light")}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark"><Moon size={16} aria-hidden="true" />{t("navbar.dark")}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="flex items-center gap-2"><Globe size={14} aria-hidden="true" />{t("navbar.language")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={language} onValueChange={setLanguage}>
          <DropdownMenuRadioItem value="az">{t("navbar.az")}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en">{t("navbar.en")}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
