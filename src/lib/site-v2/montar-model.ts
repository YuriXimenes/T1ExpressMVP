import type { AccessoryKind, PedidoGroup, PedidoKind, PriceMode } from "@/lib/types/order";
import type { GameTag } from "@/lib/types/signup";

/**
 * Modelo da tela Montar pedido do layout novo (igual ao protótipo híbrido, pedido-montar.html
 * e assets/pages/pedido.js): cada loja tem PEDIDOS (nº da loja) e cada ITEM tem o seu tipo.
 * Para gravar, vira os mesmos grupos de sempre (um por pedido + tipo).
 */

export const KINDS: { id: PedidoKind; label: string; short: string; icon: "layers" | "package" | "box" | "shapes" }[] = [
  { id: "cartas-avulsas", label: "Cartas avulsas", short: "Carta avulsa", icon: "layers" },
  { id: "boosters", label: "Boosters", short: "Booster", icon: "package" },
  { id: "deck-box", label: "Deck box", short: "Deck box", icon: "box" },
  { id: "acessorios", label: "Acessórios", short: "Acessório", icon: "shapes" },
];

/** Jogos na ordem e com os nomes do protótipo; o valor gravado é o do banco. */
export const GAMES: { id: GameTag; label: string }[] = [
  { id: "magic", label: "Magic" },
  { id: "pokemon", label: "Pokémon" },
  { id: "yugioh", label: "Yu-Gi-Oh!" },
  { id: "lorcana", label: "Lorcana" },
  { id: "fab", label: "Flesh and Blood" },
  { id: "outro", label: "Outro" },
];

export const ACCESSORIES: { id: AccessoryKind; label: string }[] = [
  { id: "sleeve", label: "Sleeve" },
  { id: "perfect-fit", label: "Perfect fit" },
  { id: "playmat", label: "Playmat" },
  { id: "fichario", label: "Fichário" },
  { id: "case", label: "Case" },
  { id: "outro", label: "Outro" },
];

export interface MItem {
  id: string;
  kind: PedidoKind;
  name: string;
  /** "" = ainda não escolhido. */
  game: GameTag | "";
  otherGame?: string;
  /** "" = ainda não escolhido. */
  accessory: AccessoryKind | "";
  qty: number;
  price: number;
  priceMode: PriceMode;
}

export interface MPedido {
  id: string;
  orderNumber: string;
  items: MItem[];
}

const uid = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));

export const hasGame = (k: PedidoKind) => k === "cartas-avulsas" || k === "boosters";

export function nameLabel(k: PedidoKind): string {
  return { "cartas-avulsas": "Nome da carta", boosters: "Coleção do booster", "deck-box": "Modelo do deck box", acessorios: "Descrição" }[k];
}
export function namePh(k: PedidoKind): string {
  return {
    "cartas-avulsas": "Ex.: Charizard ex (Obsidian Flames)",
    boosters: "Ex.: Escarlate e Violeta 151",
    "deck-box": "Ex.: Ultimate Guard Boulder 100+",
    acessorios: "Ex.: Dragon Shield Matte (100)",
  }[k];
}

export function newItem(kind: PedidoKind = "cartas-avulsas"): MItem {
  return { id: uid(), kind, name: "", game: "", accessory: "", qty: 1, price: 0, priceMode: "unit" };
}
export function newPedido(kind: PedidoKind = "cartas-avulsas"): MPedido {
  return { id: uid(), orderNumber: "", items: [newItem(kind)] };
}

export function itemValue(it: Pick<MItem, "price" | "qty" | "priceMode">): number {
  const v = it.priceMode === "total" ? Number(it.price) || 0 : (Number(it.price) || 0) * (Number(it.qty) || 0);
  return Math.round(v * 100) / 100;
}
export const pedidoValue = (p: MPedido) => Math.round(p.items.reduce((a, it) => a + itemValue(it), 0) * 100) / 100;
export const storeValue = (ps: MPedido[]) => Math.round(ps.reduce((a, p) => a + pedidoValue(p), 0) * 100) / 100;

/** O que falta no item (textos do protótipo). */
export function itemMissing(it: MItem): string[] {
  const m: string[] = [];
  if (it.kind === "acessorios") {
    if (!it.accessory) m.push("tipo do acessório");
    if (it.accessory === "outro" && !it.name.trim()) m.push("descrição");
  } else if (!it.name.trim()) m.push(nameLabel(it.kind).toLowerCase());
  if (hasGame(it.kind)) {
    if (!it.game) m.push("jogo");
    else if (it.game === "outro" && !(it.otherGame ?? "").trim()) m.push("qual jogo");
  }
  if (!(Number(it.qty) >= 1)) m.push("quantidade");
  if (!(Number(it.price) > 0)) m.push("preço");
  return m;
}
export const validItem = (it: MItem) => itemMissing(it).length === 0;
export const blankItem = (it: MItem) => !it.name.trim() && !(Number(it.price) > 0) && !(it.kind === "acessorios" && it.accessory) && !it.game;
export const blankPedido = (p: MPedido) => !p.orderNumber.trim() && p.items.every(blankItem);

/** 'ok' (≥1 item válido e nenhum incompleto) | 'warn' (algo incompleto) | 'empty'. */
export function storeStatus(ps: MPedido[]) {
  let valid = 0;
  let bad = 0;
  for (const p of ps) for (const it of p.items) if (validItem(it)) valid++;
  else if (!blankItem(it)) bad++;
  return { valid, bad, status: (bad ? "warn" : valid ? "ok" : "empty") as "ok" | "warn" | "empty" };
}

/** "12,50" → 12.5 (aceita "1.234,56" e "12.5"). */
export function parseMoney(v: string): number {
  let s = String(v ?? "").trim().replace(/[^\d,.]/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}
export const fmtMoneyInput = (n: number) => (n ? n.toFixed(2).replace(".", ",") : "");

/** Pedidos → grupos gravados (sem itens em branco; pedido sem itens some). */
export function toGroups(ps: MPedido[]): PedidoGroup[] {
  const out: PedidoGroup[] = [];
  for (const p of ps) {
    const items = p.items.filter((it) => !blankItem(it));
    for (const k of KINDS) {
      const its = items.filter((it) => it.kind === k.id);
      if (!its.length) continue;
      out.push({
        id: `${p.id}~${k.id}`,
        kind: k.id,
        orderNumber: p.orderNumber.trim(),
        cardItems:
          k.id === "acessorios"
            ? []
            : its.map((it) => ({
                id: it.id,
                cardName: it.name.trim(),
                game: (it.game || "magic") as GameTag,
                ...(it.game === "outro" && it.otherGame?.trim() ? { otherGame: it.otherGame.trim() } : {}),
                price: Number(it.price) || 0,
                priceMode: it.priceMode,
                quantity: Number(it.qty) || 1,
              })),
        accessoryItems:
          k.id === "acessorios"
            ? its.map((it) => ({
                id: it.id,
                accessory: (it.accessory || "outro") as AccessoryKind,
                ...(it.name.trim() ? { otherAccessory: it.name.trim() } : {}),
                price: Number(it.price) || 0,
                priceMode: it.priceMode,
                quantity: Number(it.qty) || 1,
              }))
            : [],
      });
    }
  }
  return out;
}

/** Grupos (rascunho antigo, importação) → pedidos, juntando pelo número do pedido. */
export function fromGroups(groups: PedidoGroup[]): MPedido[] {
  const by = new Map<string, MPedido>();
  for (const g of groups) {
    const sep = g.id.indexOf("~");
    const key = sep > 0 ? "id:" + g.id.slice(0, sep) : "n:" + g.orderNumber.trim();
    let p = by.get(key);
    if (!p) {
      p = { id: sep > 0 ? g.id.slice(0, sep) : uid(), orderNumber: g.orderNumber, items: [] };
      by.set(key, p);
    }
    for (const c of g.cardItems)
      p.items.push({ id: c.id, kind: g.kind === "acessorios" ? "cartas-avulsas" : g.kind, name: c.cardName, game: c.game, otherGame: c.otherGame, accessory: "", qty: c.quantity, price: c.price, priceMode: c.priceMode });
    for (const a of g.accessoryItems)
      p.items.push({ id: a.id, kind: "acessorios", name: a.otherAccessory ?? "", game: "", accessory: a.accessory, qty: a.quantity, price: a.price, priceMode: a.priceMode });
  }
  const list = [...by.values()];
  for (const p of list) if (!p.items.length) p.items.push(newItem());
  return list.length ? list : [newPedido()];
}

/** Pedidos da loja no formato que a importação (planImport) espera, como no protótipo. */
export function asLots(ps: MPedido[]): PedidoGroup[] {
  return ps.map((p) => ({
    id: p.id,
    kind: "cartas-avulsas",
    orderNumber: p.orderNumber,
    cardItems: p.items
      .filter((it) => it.kind !== "acessorios")
      .map((it) => ({ id: it.id, cardName: it.name, game: (it.game || "magic") as GameTag, price: Number(it.price) || 0, priceMode: it.priceMode, quantity: Number(it.qty) || 1 })),
    accessoryItems: p.items
      .filter((it) => it.kind === "acessorios")
      .map((it) => ({ id: it.id, accessory: (it.accessory || "outro") as AccessoryKind, price: Number(it.price) || 0, priceMode: it.priceMode, quantity: Number(it.qty) || 1 })),
  }));
}

/** Título do item na conferência (T1P.itemTitle). */
export function itemTitle(it: MItem): string {
  if (it.kind === "acessorios") {
    const a = ACCESSORIES.find((x) => x.id === it.accessory);
    const t = a ? (a.id === "outro" ? "Acessório" : a.label) : "Acessório";
    return it.name ? `${t} · ${it.name}` : t;
  }
  return it.name || KINDS.find((k) => k.id === it.kind)!.label;
}

/** "Pokémon · 2 un. · R$ 30,00 cada" (T1P.itemMeta). */
export function itemMeta(it: MItem, money: (n: number) => string): string {
  const parts: string[] = [];
  if (hasGame(it.kind) && it.game) parts.push(it.game === "outro" ? it.otherGame || "Outro jogo" : GAMES.find((g) => g.id === it.game)!.label);
  parts.push(`${it.qty} un.`);
  parts.push(it.priceMode === "total" ? `${money(it.price)} no total` : `${money(it.price)} cada`);
  return parts.join(" · ");
}
