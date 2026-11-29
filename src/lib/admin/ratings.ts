"use client";

import { createBrowserClient } from "@/lib/supabase/client";
import { friendlyAdminError } from "@/lib/admin/api";

/** Avaliações dos clientes (0030), para a equipe com "Pedidos › Ver". */
export interface AdminRating {
  orderId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  customerEmail: string;
  destinationStoreId: string;
  originStoreIds: string[];
}

interface Row {
  order_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
  order: {
    customer: { name: string | null; email: string | null } | null;
    destination: { code: string } | null;
    origins: { store: { code: string } | null }[] | null;
  } | null;
}

const SELECT = `order_id, rating, comment, created_at, updated_at,
  order:orders!order_id(
    customer:profiles!user_id(name, email),
    destination:stores!destination_store_id(code),
    origins:order_origin_stores(store:stores(code))
  )`;

const map = (r: Row): AdminRating => ({
  orderId: r.order_id,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  customerName: r.order?.customer?.name ?? "",
  customerEmail: r.order?.customer?.email ?? "",
  destinationStoreId: r.order?.destination?.code ?? "",
  originStoreIds: (r.order?.origins ?? [])
    .map((o) => o.store?.code)
    .filter((c): c is string => !!c),
});

export async function fetchRatings(): Promise<AdminRating[]> {
  const out: Row[] = [];
  const PAGE = 1000;
  for (let page = 0; ; page++) {
    const { data, error } = await createBrowserClient()
      .from("order_ratings" as never)
      .select(SELECT)
      .order("created_at", { ascending: false })
      .range(page * PAGE, (page + 1) * PAGE - 1)
      .returns<Row[]>();
    if (error) throw friendlyAdminError(error);
    out.push(...(data ?? []));
    if ((data ?? []).length < PAGE) break;
  }
  return out.map(map);
}

export async function fetchOrderRating(orderId: string): Promise<AdminRating | null> {
  const { data, error } = await createBrowserClient()
    .from("order_ratings" as never)
    .select(SELECT)
    .eq("order_id", orderId)
    .maybeSingle<Row>();
  if (error) throw friendlyAdminError(error);
  return data ? map(data) : null;
}

/** Média (1 casa), total e quantas de cada nota. */
export function summarizeRatings(list: { rating: number }[]) {
  const counts = [0, 0, 0, 0, 0];
  for (const r of list) if (r.rating >= 1 && r.rating <= 5) counts[r.rating - 1]++;
  const total = counts.reduce((a, b) => a + b, 0);
  const sum = counts.reduce((a, c, i) => a + c * (i + 1), 0);
  return {
    total,
    average: total ? Math.round((sum / total) * 10) / 10 : null,
    counts,
    /** % de notas 4 e 5. */
    goodPct: total ? Math.round(((counts[3] + counts[4]) / total) * 100) : null,
  };
}
