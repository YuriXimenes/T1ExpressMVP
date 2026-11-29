import type {
  AccessoryKind,
  PedidoGroup,
  PedidoKind,
  PriceMode,
} from "@/lib/types/order";
import type { GameTag } from "@/lib/types/signup";

/**
 * "Tipo por item" (montador do layout novo): cada loja tem pedidos (nº da loja) e
 * cada item escolhe o seu tipo. Para gravar, os itens viram os mesmos grupos de
 * sempre (um grupo por pedido + tipo), então o banco não muda.
 *
 * O id do grupo leva o id do pedido ("pedido~tipo") para remontar os pedidos sem
 * misturar dois pedidos com o mesmo número (ou sem número). Grupos vindos de
 * outro lugar (importação, rascunho antigo) são juntados pelo número do pedido.
 */

export const KIND_ORDER: PedidoKind[] = [
  "cartas-avulsas",
  "boosters",
  "deck-box",
  "acessorios",
];
const SEP = "~";

export interface DraftItem {
  id: string;
  kind: PedidoKind;
  /** Nome da carta, do booster/coleção ou do deck box. */
  cardName: string;
  game: GameTag;
  otherGame?: string;
  accessory: AccessoryKind;
  otherAccessory?: string;
  price: number;
  priceMode: PriceMode;
  quantity: number;
}

export interface DraftPedido {
  id: string;
  orderNumber: string;
  items: DraftItem[];
}

const uid = () => crypto.randomUUID();

export function makeDraftItem(kind: PedidoKind = "cartas-avulsas"): DraftItem {
  return {
    id: uid(),
    kind,
    cardName: "",
    game: "magic",
    accessory: "sleeve",
    price: 0,
    priceMode: "unit",
    quantity: 1,
  };
}

export function makeDraftPedido(kind: PedidoKind = "cartas-avulsas"): DraftPedido {
  return { id: uid(), orderNumber: "", items: [makeDraftItem(kind)] };
}

export function draftItemTotal(
  item: Pick<DraftItem, "price" | "priceMode" | "quantity">,
): number {
  return item.priceMode === "total" ? item.price : item.price * item.quantity;
}

/** Grupos (formato gravado) → pedidos com itens de tipos variados. */
export function groupsToPedidos(groups: PedidoGroup[]): DraftPedido[] {
  const byKey = new Map<string, DraftPedido>();
  for (const g of groups) {
    const sep = g.id.indexOf(SEP);
    const key = sep > 0 ? `id:${g.id.slice(0, sep)}` : `n:${g.orderNumber.trim()}`;
    let p = byKey.get(key);
    if (!p) {
      p = {
        id: sep > 0 ? g.id.slice(0, sep) : uid(),
        orderNumber: g.orderNumber,
        items: [],
      };
      byKey.set(key, p);
    }
    if (!p.orderNumber && g.orderNumber) p.orderNumber = g.orderNumber;
    if (g.kind === "acessorios") {
      for (const a of g.accessoryItems) {
        p.items.push({
          id: a.id,
          kind: "acessorios",
          cardName: "",
          game: "magic",
          accessory: a.accessory,
          otherAccessory: a.otherAccessory,
          price: a.price,
          priceMode: a.priceMode,
          quantity: a.quantity,
        });
      }
    } else {
      for (const c of g.cardItems) {
        p.items.push({
          id: c.id,
          kind: g.kind,
          cardName: c.cardName,
          game: c.game,
          otherGame: c.otherGame,
          accessory: "sleeve",
          price: c.price,
          priceMode: c.priceMode,
          quantity: c.quantity,
        });
      }
    }
  }
  const out = [...byKey.values()];
  for (const p of out) if (p.items.length === 0) p.items.push(makeDraftItem());
  return out.length ? out : [makeDraftPedido()];
}

/** Pedidos → grupos (um por pedido + tipo, na ordem dos tipos). */
export function pedidosToGroups(pedidos: DraftPedido[]): PedidoGroup[] {
  const groups: PedidoGroup[] = [];
  for (const p of pedidos) {
    let any = false;
    for (const kind of KIND_ORDER) {
      const items = p.items.filter((it) => it.kind === kind);
      if (!items.length) continue;
      any = true;
      groups.push({
        id: `${p.id}${SEP}${kind}`,
        kind,
        orderNumber: p.orderNumber,
        cardItems:
          kind === "acessorios"
            ? []
            : items.map((it) => ({
                id: it.id,
                cardName: it.cardName,
                game: it.game,
                ...(it.game === "outro" && it.otherGame
                  ? { otherGame: it.otherGame }
                  : {}),
                price: it.price,
                priceMode: it.priceMode,
                quantity: it.quantity,
              })),
        accessoryItems:
          kind === "acessorios"
            ? items.map((it) => ({
                id: it.id,
                accessory: it.accessory,
                ...(it.accessory === "outro" && it.otherAccessory
                  ? { otherAccessory: it.otherAccessory }
                  : {}),
                price: it.price,
                priceMode: it.priceMode,
                quantity: it.quantity,
              }))
            : [],
      });
    }
    if (!any) {
      groups.push({
        id: `${p.id}${SEP}cartas-avulsas`,
        kind: "cartas-avulsas",
        orderNumber: p.orderNumber,
        cardItems: [],
        accessoryItems: [],
      });
    }
  }
  return groups;
}
