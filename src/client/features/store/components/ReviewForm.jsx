// client/features/store/components/ReviewForm.jsx

import React, { memo, useMemo, useState } from "react";
import { Star, Send } from "lucide-react";

import { addReview } from "../model/storeService";
import { cx, clamp } from "../lib/helpers";

// shadcn/ui (səndə hazırdır)
import { Button } from "@/shared/ui/shared/button";
import { Input } from "@/shared/ui/shared/input";
import { Textarea } from "@/shared/ui/shared/textarea";
import { Separator } from "@/shared/ui/shared/separator";
import { Badge } from "@/shared/ui/shared/badge";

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

  // UX: rating display (hover varsa hover göstərsin)
  const displayRating = useMemo(() => {
    return hoverRating !== null ? hoverRating : rating;
  }, [hoverRating, rating]);

  // -----------------------------
  // Simple validation
  // -----------------------------
  const validate = () => {
    if (!productId) return "Product id not found.";
    if (clamp(Number(rating), 1, 5) < 1) return "Please select a rating.";
    if (title.trim().length < 3) return "Title must be at least 3 characters.";
    if (body.trim().length < 10) return "Review must be at least 10 characters.";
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      /**
       * addReview -> storeService daxilində localStorage-a yazır
       * və normalize edib yeni review qaytarır.
       */
      const newReview = addReview({
        productId,
        reviewerName: reviewerName.trim() || "Anonymous",
        rating,
        title,
        body,
        verifiedPurchase,
      });

      // Parent component (ReviewsList) yenilənməsi üçün callback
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
        "rounded-3xl p-5 sm:p-6",
        "border border-white/10 bg-white/[0.03]",
        "backdrop-blur-xl",
        "shadow-[0_0_30px_rgba(0,0,0,0.35)]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-black tracking-tight text-white">
            Write a review
          </h3>
          <p className="mt-1 text-sm text-white/50">
            Share your experience to help others choose better.
          </p>
        </div>

        <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70">
          {displayRating}/5
        </Badge>
      </div>

      <Separator className="my-5 bg-white/10" />

      {/* Rating Stars */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const val = i + 1;
            const active = val <= displayRating;

            return (
              <button
                key={val}
                type="button"
                onClick={() => setRating(val)}
                onMouseEnter={() => setHoverRating(val)}
                onMouseLeave={() => setHoverRating(null)}
                className={cx(
                  "h-10 w-10 rounded-full",
                  "flex items-center justify-center",
                  "border border-white/10 bg-black/30",
                  "hover:bg-white/10 hover:border-white/20",
                  "transition-all active:scale-95"
                )}
                aria-label={`Set rating ${val}`}
              >
                <Star
                  size={18}
                  className={active ? "text-accent" : "text-white/25"}
                  style={{
                    fill: active ? "rgba(212,244,88,0.9)" : "transparent",
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Verified toggle */}
        <label className="flex items-center gap-2 text-xs font-bold text-white/55 select-none">
          <input
            type="checkbox"
            checked={verifiedPurchase}
            onChange={(e) => setVerifiedPurchase(e.target.checked)}
            className="accent-[#d4f458] h-4 w-4"
          />
          Verified purchase
        </label>
      </div>

      {/* Inputs */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <p className="text-xs font-black uppercase tracking-widest text-white/40">
            Your name
          </p>
          <Input
            value={reviewerName}
            onChange={(e) => setReviewerName(e.target.value)}
            placeholder="e.g. Farhad"
            className={cx(
              "h-12 rounded-2xl",
              "bg-black/30 border border-white/10 text-white",
              "placeholder:text-white/30",
              "focus-visible:ring-0 focus-visible:ring-offset-0"
            )}
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-black uppercase tracking-widest text-white/40">
            Title
          </p>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short summary"
            className={cx(
              "h-12 rounded-2xl",
              "bg-black/30 border border-white/10 text-white",
              "placeholder:text-white/30",
              "focus-visible:ring-0 focus-visible:ring-offset-0"
            )}
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-xs font-black uppercase tracking-widest text-white/40">
          Review
        </p>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your honest review..."
          className={cx(
            "min-h-[130px] rounded-2xl",
            "bg-black/30 border border-white/10 text-white",
            "placeholder:text-white/30",
            "focus-visible:ring-0 focus-visible:ring-offset-0"
          )}
        />
      </div>

      {/* Error */}
      {error && (
        <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Submit */}
      <div className="mt-5 flex items-center justify-end gap-3">
        <Button
          type="submit"
          disabled={isSubmitting}
          className={cx(
            "h-12 rounded-2xl px-6",
            "bg-accent text-black font-black",
            "hover:bg-[#c9e82e]",
            "shadow-[0_0_18px_rgba(212,244,88,0.25)]",
            "active:scale-[0.99] transition-all",
            isSubmitting ? "opacity-70 pointer-events-none" : ""
          )}
        >
          <Send size={16} className="mr-2" />
          {isSubmitting ? "Posting..." : "Post review"}
        </Button>
      </div>
    </form>
  );
};

export default memo(ReviewForm);
