/**
 * Depoimentos da Home (seção "Quem já usa").
 * PROVISÓRIO: textos ilustrativos do protótipo, publicados sem aviso por decisão de 2026-11-29.
 * Trocar por depoimentos reais (ex.: os autorizados na Pesquisa, Admin › Pesquisa) — basta editar esta lista.
 */
export interface Testimonial {
  text: string;
  name: string;
  role: string;
  initials: string;
  /** Cor do avatar com as iniciais (texto branco por cima). */
  color: string;
}

export const HOME_TESTIMONIALS: Testimonial[] = [
  {
    text: "Comprei em duas lojas do outro lado da cidade e retirei tudo junto, a dez minutos de casa. Chegou lacrado, sem uma dobra.",
    name: "Rafael M.",
    role: "Colecionador · Méier",
    initials: "RM",
    color: "#1d4ed8",
  },
  {
    text: "Antes eu perdia venda pra cliente de longe. Agora é só separar o pedido e a T1 busca no balcão.",
    name: "Ana Lúcia R.",
    role: "Lojista parceira · Tijuca",
    initials: "AL",
    color: "#0f766e",
  },
  {
    text: "Declarei o valor das cartas e contratei a cobertura extra. Coragem pra mandar a mais cara do meu deck.",
    name: "Thiago S.",
    role: "Jogador competitivo · Nova Iguaçu",
    initials: "TS",
    color: "#7c3aed",
  },
];
