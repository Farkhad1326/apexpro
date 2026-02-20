import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import SettingsSection from "./SettingsSection";
import ThemeToggleButton from "@/client/components/ThemeToggleButton";

// Utility: current dark mode from DOM (works with "dark" class strategy)
function getIsDark() {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export default function ThemeSettingCard() {
  const { t } = useTranslation();
  const [isDark, setIsDark] = useState(getIsDark());

  // Keep in sync if theme changes outside this page (button elsewhere)
  useEffect(() => {
    const update = () => setIsDark(getIsDark());

    // 1) run once
    update();

    // 2) observe html class changes
    const target = document.documentElement;
    const obs = new MutationObserver(update);
    obs.observe(target, { attributes: true, attributeFilter: ["class"] });

    return () => obs.disconnect();
  }, []);

  return (
    <SettingsSection
      title={t("dashboard.settings.theme.title")}
      description={t("dashboard.settings.theme.desc")}
      right={<ThemeToggleButton />}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm text-foreground/70">
          {t("dashboard.settings.theme.current")}
        </div>

        <div className="text-sm font-semibold text-foreground">
          {isDark ? t("dashboard.settings.theme.dark") : t("dashboard.settings.theme.light")}
        </div>
      </div>
    </SettingsSection>
  );
}
