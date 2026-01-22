// client/features/store/components/ReviewCard.jsx

import React, { memo, useMemo } from "react";
import { Star, StarHalf } from "lucide-react";

import { cx, getStarsArray } from "../lib/helpers";

// shadcn/ui (səndə hazırdır)
import { Badge } from "@/shared/ui/shared/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/ui/shared/avatar";

const formatReviewDate = (iso) => {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
};

const ReviewCard = ({ review }) => {
  const stars = useMemo(() => getStarsArray(review?.rating || 0), [review?.rating]);

  const initials = useMemo(() => {
    const name = String(review?.reviewerName || "User").trim();
    return name.charAt(0).toUpperCase();
  }, [review?.reviewerName]);

  return (
    <div
      className={cx(
        "rounded-2xl p-4 sm:p-5",
        "border border-white/10 bg-white/[0.03]",
        "backdrop-blur-xl",
        "shadow-[0_0_25px_rgba(0,0,0,0.35)]",
        "transition-all"
      )}
    >
      {/* TOP: avatar + name + verified */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-10 w-10 border border-white/10 bg-white/5">
            {/* 
              AvatarImage optional:
              Əgər gələcəkdə reviewer avatar URL əlavə etsən, burada göstəriləcək.
            */}
            <AvatarImage src={review?.avatarUrl || ""} alt={review?.reviewerName || "User"} />
            <AvatarFallback className="bg-black/40 text-white font-black">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <p className="truncate text-sm font-black tracking-tight text-white">
                {review?.reviewerName || "Anonymous"}
              </p>

              {review?.verifiedPurchase && (
                <Badge className="rounded-full bg-accent text-black font-black px-2 py-0.5">
                  Verified
                </Badge>
              )}
            </div>

            <p className="text-xs text-white/40 mt-0.5">
              {formatReviewDate(review?.createdAt)}
            </p>
          </div>
        </div>

        {/* Rating */}
        <div className="flex items-center gap-1 shrink-0">
          {Array.from({ length: stars.full }).map((_, i) => (
            <Star
              key={`full-${i}`}
              size={14}
              className="text-accent"
              style={{ fill: "rgba(212,244,88,0.9)" }}
            />
          ))}

          {stars.half === 1 && (
            <StarHalf
              size={14}
              className="text-accent"
              style={{ fill: "rgba(212,244,88,0.9)" }}
            />
          )}

          {Array.from({ length: stars.empty }).map((_, i) => (
            <Star key={`empty-${i}`} size={14} className="text-white/20" />
          ))}

          <span className="ml-2 text-xs font-extrabold text-white/55">
            {Number(review?.rating || 0).toFixed(1)}
          </span>
        </div>
      </div>

      {/* Title */}
      {review?.title && (
        <h4 className="mt-3 text-sm font-black text-white tracking-tight">
          {review.title}
        </h4>
      )}

      {/* Body */}
      {review?.body && (
        <p className="mt-2 text-sm text-white/55 leading-relaxed">
          {review.body}
        </p>
      )}
    </div>
  );
};

export default memo(ReviewCard);
