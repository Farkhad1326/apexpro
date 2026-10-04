import React, { memo, useMemo } from "react";
import { Star, StarHalf, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası

import { cx, getStarsArray } from "@/client/features/store/lib/helpers";

// shadcn/ui
import { Badge } from "@/shared/ui/shadcn/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/ui/shadcn/avatar";

// Tarixi cari dilə uyğun formatlamaq üçün köməkçi funksiya
const formatReviewDate = (iso, locale = "en-US") => {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
};

const ReviewCard = ({ review }) => {
  const { t, i18n } = useTranslation(); // ✅ Tərcümə Hook-u
  
  const stars = useMemo(() => getStarsArray(review?.rating || 0), [review?.rating]);

  // Cari dildən asılı olaraq tarix lokalı (en-US və ya az-AZ)
  const currentLocale = i18n.language === 'az' ? 'az-AZ' : 'en-US';

  const initials = useMemo(() => {
    const name = String(review?.reviewerName || t("store.review.anonymous")).trim();
    return name.charAt(0).toUpperCase();
  }, [review?.reviewerName, t]);

  return (
    <div
      className={cx(
        "rounded-2xl p-5 transition-all duration-300",
        "bg-white border border-gray-100 shadow-sm hover:shadow-md",
        "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_25px_rgba(0,0,0,0.35)] dark:hover:bg-white/5"
      )}
    >
      {/* TOP: Avatar + Name + Verified */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar 
            className={cx(
              "h-10 w-10 border",
              "bg-gray-100 border-gray-200",
              "dark:bg-white/5 dark:border-white/10"
            )}
          >
            <AvatarImage src={review?.avatarUrl || ""} alt={review?.reviewerName || t("store.review.fallback_user")} />
            <AvatarFallback 
                className={cx(
                    "font-bold",
                    "bg-gray-100 text-zinc-600",
                    "dark:bg-black/40 dark:text-white"
                )}
            >
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-zinc-900 dark:text-white">
                {review?.reviewerName || t("store.review.anonymous")}
              </p>

              {review?.verifiedPurchase && (
                <Badge className="rounded-full bg-emerald-100 text-emerald-700 dark:bg-accent dark:text-black font-bold px-2 py-0.5 text-[10px] gap-1 shadow-none border-none">
                  <ShieldCheck size={10} className="mb-0.5" />
                  {t("store.review.verified")}
                </Badge>
              )}
            </div>

            <p className="text-xs text-gray-400 dark:text-white/40 mt-0.5 font-medium">
              {formatReviewDate(review?.createdAt, currentLocale)}
            </p>
          </div>
        </div>

        {/* Rating Stars */}
        <div className="flex items-center gap-1 shrink-0 bg-gray-50 dark:bg-white/5 px-2 py-1 rounded-lg">
          {Array.from({ length: stars.full }).map((_, i) => (
            <Star
              key={`full-${i}`}
              size={12}
              className="text-orange-400 dark:text-accent fill-current"
            />
          ))}

          {stars.half === 1 && (
            <StarHalf
              size={12}
              className="text-orange-400 dark:text-accent fill-current"
            />
          )}

          {Array.from({ length: stars.empty }).map((_, i) => (
            <Star key={`empty-${i}`} size={12} className="text-gray-300 dark:text-white/20" />
          ))}
        </div>
      </div>

      {/* Review Content */}
      <div className="mt-4 pl-[52px]">
        {review?.title && (
          <h4 className="text-sm font-black text-zinc-900 dark:text-white tracking-tight mb-1">
            {review.title}
          </h4>
        )}

        {review?.body && (
          <p className="text-sm text-gray-600 dark:text-white/60 leading-relaxed">
            {review.body}
          </p>
        )}
      </div>
    </div>
  );
};

export default memo(ReviewCard);