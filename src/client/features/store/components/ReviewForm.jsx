// client/features/store/components/ReviewForm.jsx

import React, { memo, useMemo, useState } from "react";
import { Star, Send } from "lucide-react";

// ✅ Use selectors writer (UI schema) so ReviewCard renders correctly
import { addReviewToProduct } from "@/client/features/store/model/storeSelectors";
import { cx, clamp } from "@/client/features/store/lib/helpers";

// shadcn/ui
import { Button } from "@/shared/ui/shadcn/button";
import { Input } from "@/shared/ui/shadcn/input";
import { Textarea } from "@/shared/ui/shadcn/textarea";
import { Separator } from "@/shared/ui/shadcn/separator";
import { Badge } from "@/shared/ui/shadcn/badge";

const ReviewForm = ({ productId, onReviewAdded }) => {
  // -----------------------------
  // Form State
  // -----------------------------
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(null);

  const [reviewerName, setReviewerName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const [verifiedPurchase, setVerifiedPurchase] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // UX: rating display
  const displayRating = useMemo(() => {
    return hoverRating !== null ? hoverRating : rating;
  }, [hoverRating, rating]);

  // -----------------------------
  // Validation
  // -----------------------------
  const validate = () => {
    const pid = String(productId ?? "").trim();
    if (!pid) return "Product id not found.";

    const r = Number(rating);
    if (!Number.isFinite(r) || r < 1 || r > 5) return "Please select a rating.";

    const t = title.trim();
    const b = body.trim();

    if (t.length < 3) return "Title must be at least 3 characters.";
    if (b.length < 10) return "Review must be at least 10 characters.";

    return "";
  };

  const reset = () => {
    setRating(5);
    setHoverRating(null);
    setReviewerName("");
    setTitle("");
    setBody("");
    setVerifiedPurchase(false);
    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      const pid = String(productId ?? "").trim();
      const safeRating = clamp(Number(rating), 1, 5);

      // ✅ Writes UI-compatible schema into LS ("apexpro.store.reviews.v1")
      const newReview = addReviewToProduct(pid, {
        reviewerName: reviewerName.trim() || "Anonymous",
        rating: safeRating,
        title: title.trim(),
        body: body.trim(),
        verifiedPurchase,
      });

      // Parent usually just forces refresh; still pass newReview for flexibility
      onReviewAdded?.(newReview);
      reset();
    } catch (err) {
      setError(err?.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cx(
        "rounded-3xl p-6 sm:p-8 transition-colors duration-300",
        // Light Mode: Clean White Card
        "bg-white border border-gray-200 shadow-sm",
        // Dark Mode: Glassmorphism
        "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_30px_rgba(0,0,0,0.35)]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-white">
            Write a review
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-white/50">
            Share your experience to help others choose better.
          </p>
        </div>

        <Badge
          className={cx(
            "rounded-full px-3 py-1 font-bold",
            // Light
            "bg-gray-100 border border-gray-200 text-zinc-900",
            // Dark
            "dark:bg-white/5 dark:border-white/10 dark:text-white/70"
          )}
        >
          {displayRating}/5
        </Badge>
      </div>

      <Separator className="my-6 bg-gray-100 dark:bg-white/10" />

      {/* Rating Stars */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => {
            const val = i + 1;
            const active = val <= displayRating;

            return (
              <button
                key={val}
                type="button"
                disabled={isSubmitting}
                onClick={() => setRating(val)}
                onMouseEnter={() => setHoverRating(val)}
                onMouseLeave={() => setHoverRating(null)}
                className={cx(
                  "h-10 w-10 rounded-full transition-all active:scale-95",
                  "flex items-center justify-center border",
                  // Light
                  "bg-white border-gray-200 hover:bg-gray-50",
                  // Dark
                  "dark:bg-black/30 dark:border-white/10 dark:hover:bg-white/10 dark:hover:border-white/20",
                  isSubmitting ? "opacity-70 pointer-events-none" : ""
                )}
                aria-label={`Set rating ${val}`}
              >
                <Star
                  size={20}
                  className={cx(
                    "transition-colors",
                    active
                      ? "text-orange-400 fill-orange-400 dark:text-accent dark:fill-accent"
                      : "text-gray-300 dark:text-white/25"
                  )}
                />
              </button>
            );
          })}
        </div>

        {/* Verified Toggle */}
        <label className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-white/55 select-none cursor-pointer group">
          <input
            type="checkbox"
            checked={verifiedPurchase}
            onChange={(e) => setVerifiedPurchase(e.target.checked)}
            className="accent-zinc-900 dark:accent-[#d4f458] h-4 w-4 cursor-pointer"
            disabled={isSubmitting}
          />
          <span className="group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
            Verified purchase
          </span>
        </label>
      </div>

      {/* Inputs */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">
            Your name
          </p>
          <Input
            value={reviewerName}
            onChange={(e) => setReviewerName(e.target.value)}
            placeholder="e.g. Alex"
            className={cx(
              "h-12 rounded-xl transition-all",
              // Light
              "bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900",
              // Dark
              "dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30 dark:focus:border-white/30"
            )}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">
            Title
          </p>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short summary"
            className={cx(
              "h-12 rounded-xl transition-all",
              // Light
              "bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900",
              // Dark
              "dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30 dark:focus:border-white/30"
            )}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40">
          Review
        </p>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your honest review..."
          className={cx(
            "min-h-[130px] rounded-xl transition-all",
            // Light
            "bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus:bg-white focus:border-zinc-900",
            // Dark
            "dark:bg-black/30 dark:border-white/10 dark:text-white dark:placeholder:text-white/30 dark:focus:border-white/30"
          )}
          disabled={isSubmitting}
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Submit Button */}
      <div className="mt-6 flex items-center justify-end">
        <Button
          type="submit"
          disabled={isSubmitting}
          className={cx(
            "h-12 rounded-xl px-8 font-black transition-all active:scale-[0.98]",
            // Light
            "bg-zinc-900 text-white hover:bg-zinc-800 shadow-lg shadow-zinc-900/10",
            // Dark
            "dark:bg-accent dark:text-black dark:hover:bg-[#c9e82e] dark:shadow-[0_0_18px_rgba(212,244,88,0.25)]",
            isSubmitting ? "opacity-70 pointer-events-none" : ""
          )}
        >
          <Send size={16} className="mr-2" />
          {isSubmitting ? "Posting..." : "Post Review"}
        </Button>
      </div>
    </form>
  );
};

export default memo(ReviewForm);
