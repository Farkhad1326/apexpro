// client/features/store/components/ReviewsList.jsx

import React, { useMemo, useState } from "react";
import { Star, ShieldCheck, ArrowUpDown } from "lucide-react";

import ReviewCard from "./ReviewCard";
import { cx } from "../lib/helpers";
import { getReviewsForProduct } from "../model/storeService";

// shadcn/ui
import { Button } from "@/shared/ui/shared/button";
import { Separator } from "@/shared/ui/shared/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/shared/select";

const ReviewsList = ({ productId }) => {
  const [sort, setSort] = useState("newest");

  /**
   * ✅ Qəliz hissə:
   * - reviews list productId ilə gəlir
   * - sort local UI control-dur
   */
  const reviews = useMemo(() => {
    const list = getReviewsForProduct(productId);

    if (sort === "newest") {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    if (sort === "highest") {
      return [...list].sort((a, b) => Number(b.rating) - Number(a.rating));
    }

    if (sort === "lowest") {
      return [...list].sort((a, b) => Number(a.rating) - Number(b.rating));
    }

    return list;
  }, [productId, sort]);

  const averageRating = useMemo(() => {
    if (!reviews.length) return 0;
    const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
    return Number((total / reviews.length).toFixed(1));
  }, [reviews]);

  return (
    <div
      className={cx(
        "rounded-3xl border border-white/10 bg-white/[0.03]",
        "backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.35)] p-5 sm:p-6"
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-black tracking-tight text-white">
            Reviews
          </h3>

          <div className="mt-2 flex items-center gap-3 text-white/60">
            <div className="flex items-center gap-1">
              <Star className="text-accent fill-accent" size={16} />
              <span className="text-sm font-black text-white">
                {averageRating}
              </span>
            </div>

            <span className="text-xs text-white/35">
              ({reviews.length} reviews)
            </span>

            <div className="hidden sm:flex items-center gap-2 text-xs text-white/35">
              <ShieldCheck size={14} className="text-accent" />
              Verified purchases included
            </div>
          </div>
        </div>

        {/* Sort */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white/35">
            <ArrowUpDown size={14} className="text-accent" />
            Sort
          </div>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger
              className={cx(
                "h-11 w-[170px] rounded-2xl",
                "bg-black/30 border border-white/10 text-white"
              )}
            >
              <SelectValue placeholder="Sort reviews" />
            </SelectTrigger>

            <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="highest">Highest rating</SelectItem>
              <SelectItem value="lowest">Lowest rating</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator className="my-5 bg-white/10" />

      {/* Empty state */}
      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/30 p-6 text-center">
          <p className="text-sm font-black text-white">No reviews yet</p>
          <p className="mt-1 text-xs text-white/45">
            Be the first to leave a review for this product.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsList;
