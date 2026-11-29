"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { OrderError } from "@/lib/orders/api";
import {
  RATING_COMMENT_MAX,
  RATING_LABELS,
  fetchOwnRating,
  rateOrder,
  type OrderRating,
} from "@/lib/orders/rating";
import { cn } from "@/lib/utils";
import { PillButton } from "@/components/site-v2/pill";
import { cardCls } from "./shared";

function Stars({ value, size = "size-5" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`Nota ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn(
            size,
            n <= value
              ? "fill-amber-400 text-amber-400"
              : "text-t1-line-3 fill-transparent",
          )}
        />
      ))}
    </span>
  );
}

/**
 * "Como foi sua entrega?" (0030): só para pedido retirado. Nota de 1 a 5 e comentário
 * opcional; dá para mudar depois. A equipe vê em admin › Gestão de pedidos › Avaliações.
 */
export function RatingCard({ orderId }: { orderId: string }) {
  const [saved, setSaved] = useState<OrderRating | null | undefined>(undefined); // undefined = carregando
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let off = false;
    fetchOwnRating(orderId)
      .then((r) => {
        if (off) return;
        setSaved(r);
        if (r) {
          setRating(r.rating);
          setComment(r.comment ?? "");
        }
      })
      .catch(() => {
        if (!off) {
          setSaved(null);
          setLoadFailed(true);
        }
      });
    return () => {
      off = true;
    };
  }, [orderId]);

  if (saved === undefined) return null;
  if (!scrolled && typeof window !== "undefined" && window.location.hash === "#avaliacao") {
    setScrolled(true);
    setTimeout(() => document.getElementById("avaliacao")?.scrollIntoView({ block: "start" }), 80);
  }

  async function send() {
    if (sending) return;
    setError(null);
    if (rating < 1) return setError("Escolha uma nota de 1 a 5 estrelas.");
    setSending(true);
    try {
      await rateOrder(orderId, rating, comment.trim());
      const now = new Date().toISOString();
      setSaved({
        orderId,
        rating,
        comment: comment.trim() || null,
        createdAt: saved?.createdAt ?? now,
        updatedAt: now,
      });
      setEditing(false);
    } catch (err) {
      setError(
        err instanceof OrderError
          ? err.message
          : "Não foi possível enviar. Tente novamente.",
      );
    } finally {
      setSending(false);
    }
  }

  const showForm = !saved || editing;
  const shown = hover || rating;

  return (
    <section id="avaliacao" className={cn(cardCls, "scroll-mt-24")} aria-labelledby="ratingTitle">
      <h2 id="ratingTitle" className="font-t1-display text-2xl uppercase">
        {saved && !editing ? "Sua avaliação" : "Como foi sua entrega?"}
      </h2>

      {!showForm && saved ? (
        <div className="mt-3">
          <div className="flex items-center gap-3">
            <Stars value={saved.rating} size="size-6" />
            <b className="text-sm">{RATING_LABELS[saved.rating]}</b>
          </div>
          {saved.comment && (
            <p className="text-t1-muted mt-2 text-sm">&ldquo;{saved.comment}&rdquo;</p>
          )}
          <p className="text-t1-ok-ink mt-3 text-sm">
            Obrigado! Sua opinião ajuda a melhorar a T1.
          </p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-t1-accent mt-2 text-sm font-semibold hover:underline"
          >
            Mudar avaliação
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="text-t1-muted text-sm">
            Leva 10 segundos e ajuda a gente a cuidar melhor das suas cartas.
          </p>
          <fieldset className="mt-3">
            <legend className="text-t1-label text-sm font-semibold">Sua nota</legend>
            <div
              className="mt-1 flex items-center gap-1"
              onMouseLeave={() => setHover(0)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="has-[:focus-visible]:ring-t1-brand cursor-pointer rounded-md p-1 has-[:focus-visible]:ring-2"
                  onMouseEnter={() => setHover(n)}
                >
                  <input
                    type="radio"
                    name={`rating-${orderId}`}
                    value={n}
                    checked={rating === n}
                    onChange={() => setRating(n)}
                    className="sr-only"
                  />
                  <Star
                    aria-hidden="true"
                    className={cn(
                      "size-8 transition-colors",
                      n <= shown
                        ? "fill-amber-400 text-amber-400"
                        : "text-t1-line-3 fill-transparent",
                    )}
                  />
                  <span className="sr-only">
                    {n} {n === 1 ? "estrela" : "estrelas"}: {RATING_LABELS[n]}
                  </span>
                </label>
              ))}
              <span className="text-t1-ink ml-2 text-sm font-semibold" aria-hidden="true">
                {shown ? RATING_LABELS[shown] : ""}
              </span>
            </div>
          </fieldset>
          <label
            htmlFor={`ratingComment-${orderId}`}
            className="text-t1-label mt-3 block text-sm font-semibold"
          >
            Comentário <span className="text-t1-muted font-normal">(opcional)</span>
          </label>
          <textarea
            id={`ratingComment-${orderId}`}
            maxLength={RATING_COMMENT_MAX}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="O que deu certo? O que podemos melhorar?"
            className="rounded-t1-sm border-t1-line-2 focus:border-t1-brand mt-2 min-h-[88px] w-full border bg-white px-4 py-3 text-[15px] focus:outline-none"
          />
          <p className="text-t1-dim mt-1 text-right text-xs">
            {comment.length}/{RATING_COMMENT_MAX}
          </p>
          {error && (
            <p role="alert" className="text-t1-danger-ink mt-1 text-sm font-semibold">
              {error}
            </p>
          )}
          {loadFailed && !error && (
            <p className="text-t1-muted mt-1 text-xs">
              Não conseguimos ver se você já avaliou; se já, a nova nota substitui a
              anterior.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <PillButton size="sm" onClick={() => void send()} disabled={sending}>
              {sending ? "Enviando..." : saved ? "Salvar avaliação" : "Enviar avaliação"}
            </PillButton>
            {saved && editing && (
              <PillButton
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditing(false);
                  setRating(saved.rating);
                  setComment(saved.comment ?? "");
                  setError(null);
                }}
              >
                Cancelar
              </PillButton>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
