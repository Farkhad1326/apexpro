import React from "react";
import { useTranslation } from "react-i18next";

export default function EliteProfilePage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-bold">{t("membership.elite_profile.title")}</h1>
      <p className="mt-2 text-sm opacity-75">
        {t("membership.elite_profile.desc")}
      </p>
    </div>
  );
}
