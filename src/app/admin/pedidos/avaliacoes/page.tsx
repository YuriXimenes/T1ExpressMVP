import type { Metadata } from "next";
import { AvaliacoesAdminView } from "@/components/admin/avaliacoes-admin-view";

export const metadata: Metadata = { title: "Avaliações" };

export default function AdminAvaliacoesPage() {
  return <AvaliacoesAdminView />;
}
