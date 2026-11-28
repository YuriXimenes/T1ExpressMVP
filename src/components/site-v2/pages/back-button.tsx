"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** "Página anterior": volta no histórico; sem histórico, vai para o início. */
export function BackButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
    >
      <ArrowLeft aria-hidden="true" />
      Página anterior
    </button>
  );
}
