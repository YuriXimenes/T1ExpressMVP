"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { fetchOrderRating, type AdminRating } from "@/lib/admin/ratings";
import { RATING_LABELS } from "@/lib/orders/rating";
import { cn } from "@/lib/utils";

export function RatingStars({ value, className }: { value: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`Nota ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn(
            "h-4 w-4",
            n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300",
            className,
          )}
        />
      ))}
    </span>
  );
}

/** Avaliação do cliente no detalhe do pedido (some se não houver ou sem a 0030). */
export function RatingAdminCard({ orderId }: { orderId: string }) {
  const [rating, setRating] = useState<AdminRating | null>(null);
  useEffect(() => {
    let off = false;
    fetchOrderRating(orderId)
      .then((r) => !off && setRating(r))
      .catch(() => !off && setRating(null));
    return () => {
      off = true;
    };
  }, [orderId]);
  if (!rating) return null;
  return (
    <Card className="gap-2 p-6">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        Avaliação do cliente
      </p>
      <div className="flex items-center gap-2">
        <RatingStars value={rating.rating} />
        <span className="text-sm font-medium text-slate-900">
          {RATING_LABELS[rating.rating]}
        </span>
      </div>
      {rating.comment && (
        <p className="text-sm text-slate-700">&ldquo;{rating.comment}&rdquo;</p>
      )}
      <p className="text-xs text-slate-400">
        {new Date(rating.updatedAt).toLocaleString("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        })}
        {rating.updatedAt !== rating.createdAt && " · alterada pelo cliente"}
      </p>
    </Card>
  );
}
