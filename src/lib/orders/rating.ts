"use client";

import { createBrowserClient } from "@/lib/supabase/client";
import { friendlyOrderError } from "@/lib/orders/api";

/** Avaliação do pedido pelo cliente (0030_order_ratings.sql). */
export interface OrderRating {
  orderId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export const RATING_COMMENT_MAX = 500;

export const RATING_LABELS: Record<number, string> = {
  1: "Muito ruim",
  2: "Ruim",
  3: "Regular",
  4: "Boa",
  5: "Excelente",
};

interface RatingRow {
  order_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

const mapRating = (r: RatingRow): OrderRating => ({
  orderId: r.order_id,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** A avaliação do próprio pedido (null se ainda não avaliou). */
export async function fetchOwnRating(orderId: string): Promise<OrderRating | null> {
  const { data, error } = await createBrowserClient()
    .from("order_ratings" as never)
    .select("order_id, rating, comment, created_at, updated_at")
    .eq("order_id", orderId)
    .maybeSingle<RatingRow>();
  if (error) throw friendlyOrderError(error);
  return data ? mapRating(data) : null;
}

/** Grava (ou muda) a avaliação: o banco confere dono, pedido retirado e limites. */
export async function rateOrder(
  orderId: string,
  rating: number,
  comment: string,
): Promise<void> {
  const { error } = await createBrowserClient().rpc(
    "rate_order" as never,
    {
      p_order: orderId,
      p_rating: rating,
      p_comment: comment,
    } as never,
  );
  if (error) throw friendlyOrderError(error);
}

/** Notas que o cliente já deu, por pedido (para "Avaliar entrega" em Minha conta). */
export async function fetchMyRatings(): Promise<Record<string, number>> {
  const { data, error } = await createBrowserClient()
    .from("order_ratings" as never)
    .select("order_id, rating")
    .returns<{ order_id: string; rating: number }[]>();
  if (error) throw friendlyOrderError(error);
  return Object.fromEntries((data ?? []).map((r) => [r.order_id, r.rating]));
}
