import React from "react";
import { useTranslation } from "react-i18next";
import i18n from "i18next";

import SettingsSection from "./SettingsSection";
import LanguageDropdown from "@/client/components/LanguageDropdown";

function getLangLabel(code) {
  const c = (code || "").toLowerCase();
  if (c.startsWith("az")) return "AZ";
  if (c.startsWith("en")) return "EN";
  return (code || "EN").toUpperCase();
}

export default function LanguageSettingCard() {
  const { t } = useTranslation();
  const current = i18n.language || "en";

  return (
    <SettingsSection
      title={t("dashboard.settings.language.title")}
      description={t("dashboard.settings.language.desc")}
      right={<LanguageDropdown />}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm text-foreground/70">
          {t("dashboard.settings.language.current")}
        </div>

        <div className="text-sm font-semibold text-foreground">
          {getLangLabel(current)}
        </div>
      </div>
    </SettingsSection>
  );
}
