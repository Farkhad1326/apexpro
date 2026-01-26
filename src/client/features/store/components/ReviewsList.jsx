// client/features/store/components/ReviewsList.jsx

import React, { useMemo, useState } from "react";
import { Star, ShieldCheck, ArrowUpDown, MessageSquareOff } from "lucide-react";

import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import { cx } from "../lib/helpers";
import { getReviewsForProduct } from "../model/storeService";

// shadcn/ui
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
  
  // Local state to force re-render when a new review is added via ReviewForm
  // (Since we are using localStorage service, we might need to refresh the list manually)
  const [refreshKey, setRefreshKey] = useState(0);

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
  }, [productId, sort, refreshKey]);

  const averageRating = useMemo(() => {
    if (!reviews.length) return 0;
    const total = reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
    return Number((total / reviews.length).toFixed(1));
  }, [reviews]);

  const handleReviewAdded = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="flex flex-col gap-8">
      
      {/* 1. REVIEW FORM (Write a review) */}
      <ReviewForm productId={productId} onReviewAdded={handleReviewAdded} />

      {/* 2. REVIEWS LIST CONTAINER */}
      <div
        className={cx(
          "rounded-3xl p-6 sm:p-8 transition-colors duration-300",
          // Light
          "bg-white border border-gray-200 shadow-sm",
          // Dark
          "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_30px_rgba(0,0,0,0.35)]"
        )}
      >
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div>
            <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-white">
              Customer Reviews
            </h3>

            <div className="mt-3 flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Star className="text-orange-400 dark:text-accent fill-current" size={20} />
                <span className="text-lg font-black text-zinc-900 dark:text-white">
                  {averageRating}
                </span>
              </div>

              <span className="text-sm text-gray-400 dark:text-white/35">
                based on {reviews.length} reviews
              </span>

              <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-full">
                <ShieldCheck size={14} />
                Verified purchases included
              </div>
            </div>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-400 dark:text-white/35">
              <ArrowUpDown size={14} className="text-zinc-900 dark:text-accent" />
              Sort
            </div>

            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger
                className={cx(
                  "h-11 w-[160px] rounded-xl transition-all",
                  // Light
                  "bg-gray-50 border-gray-200 text-zinc-900 focus:ring-zinc-900",
                  // Dark
                  "dark:bg-black/30 dark:border-white/10 dark:text-white dark:focus:ring-white/20"
                )}
              >
                <SelectValue placeholder="Sort reviews" />
              </SelectTrigger>

              <SelectContent 
                className={cx(
                    // Light
                    "bg-white border-gray-200 text-zinc-900",
                    // Dark
                    "dark:bg-[#0f0f11] dark:border-white/10 dark:text-white"
                )}
              >
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="highest">Highest Rating</SelectItem>
                <SelectItem value="lowest">Lowest Rating</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

        {/* List or Empty State */}
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center rounded-2xl border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/20">
            <div className="h-12 w-12 rounded-full bg-white dark:bg-white/5 flex items-center justify-center mb-3 shadow-sm">
                <MessageSquareOff className="text-gray-400 dark:text-white/40" size={24} />
            </div>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">No reviews yet</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-white/45 max-w-[200px]">
              Be the first to share your thoughts about this product.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewsList;