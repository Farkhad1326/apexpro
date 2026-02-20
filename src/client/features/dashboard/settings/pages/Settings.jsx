import React from "react";
import { useTranslation } from "react-i18next";

import LanguageSettingCard from "../components/LanguageSettingCard";
import ThemeSettingCard from "../components/ThemeSettingCard";

export default function Settings() {
  const { t } = useTranslation();

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="text-3xl font-black tracking-tight text-foreground">
          {t("dashboard.settings.title")}
        </div>
        <div className="text-sm text-foreground/60 mt-1">
          {t("dashboard.settings.subtitle")}
        </div>
      </div>

      <div className="grid gap-4 max-w-2xl">
        <LanguageSettingCard />
        <ThemeSettingCard />
      </div>
    </div>
  );
}
