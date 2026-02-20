import React from "react";
import { useTranslation } from "react-i18next";
import { Crown, Sparkles } from "lucide-react";

/**
 * EliteBadge
 * - Minimal, premium badge
 * - Light/Dark friendly
 */
export default function EliteBadge() {
  const { t } = useTranslation();

  return (
    <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold
                    bg-white/70 dark:bg-white/5 backdrop-blur">
      <span className="inline-flex items-center justify-center rounded-full border p-1
                       bg-white/60 dark:bg-white/5">
        <Crown className="h-4 w-4" />
      </span>

      <span className="tracking-wide">{t("membership.badge.elite")}</span>

      <Sparkles className="h-4 w-4 opacity-70" />
    </div>
  );
}
