"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ReviewForm({
  productId,
  isLoggedIn,
}: {
  productId: string;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [rating, setRating] = React.useState(0);
  const [hover, setHover] = React.useState(0);
  const [title, setTitle] = React.useState("");
  const [comment, setComment] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  if (!isLoggedIn) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Sign in to share your experience with this piece.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 rounded-full"
          onClick={() => router.push("/account/login?next=" + encodeURIComponent(window.location.pathname))}
        >
          Sign in to review
        </Button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      toast.error("Please select a star rating");
      return;
    }
    if (title.trim().length < 2) {
      toast.error("Please add a short title");
      return;
    }
    if (comment.trim().length < 5) {
      toast.error("Please share a few words about your experience");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, title, comment }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (data?.details?.fieldErrors?.comment?.[0]?.includes("already reviewed")) {
          toast.error("You have already reviewed this product");
        } else {
          toast.error(data?.error || "Could not submit review");
        }
        return;
      }
      toast.success("Review submitted — pending atelier approval");
      setRating(0);
      setTitle("");
      setComment("");
      router.refresh();
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-white p-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide-luxe text-[var(--obs-purple)]">
          Write a review
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Your review will appear after atelier approval.
        </p>
      </div>

      <div>
        <Label className="text-xs">Rating</Label>
        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
              className="p-1"
            >
              <Star
                className={cn(
                  "h-6 w-6 transition-all",
                  (hover || rating) >= n
                    ? "fill-[var(--obs-gold)] text-[var(--obs-gold)]"
                    : "fill-muted text-muted-foreground/40",
                )}
              />
            </button>
          ))}
          {rating > 0 && (
            <span className="ml-2 text-sm font-medium text-foreground/80">
              {rating}/5
            </span>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="review-title" className="text-xs">Title</Label>
        <Input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="Summarize your experience"
          className="mt-1.5"
        />
      </div>

      <div>
        <Label htmlFor="review-comment" className="text-xs">Your review</Label>
        <Textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={2000}
          placeholder="What did you love? What could be better?"
          rows={4}
          className="mt-1.5 resize-none"
        />
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-primary sm:w-auto"
      >
        {loading ? "Submitting…" : "Submit review"}
      </Button>
    </form>
  );
}
