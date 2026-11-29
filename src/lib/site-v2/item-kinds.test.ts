import { describe, expect, it } from "vitest";
import type { PedidoGroup } from "@/lib/types/order";
import { orderGroupTotal } from "@/components/sections/store-order-builder";
import {
  groupsToPedidos,
  makeDraftItem,
  makeDraftPedido,
  pedidosToGroups,
  type DraftPedido,
} from "./item-kinds";

const card = (id: string, name: string, price = 10, quantity = 1) => ({
  id,
  cardName: name,
  game: "pokemon" as const,
  price,
  priceMode: "unit" as const,
  quantity,
});

describe("pedidosToGroups", () => {
  it("um pedido com tipos variados vira um grupo por tipo, com o mesmo número", () => {
    const p: DraftPedido = {
      id: "p1",
      orderNumber: "123",
      items: [
        {
          ...makeDraftItem("boosters"),
          id: "a",
          cardName: "Booster OP-07",
          price: 30,
          quantity: 2,
        },
        {
          ...makeDraftItem("cartas-avulsas"),
          id: "b",
          cardName: "Pikachu ex",
          price: 50,
        },
        { ...makeDraftItem("acessorios"), id: "c", accessory: "sleeve", price: 20 },
        {
          ...makeDraftItem("cartas-avulsas"),
          id: "d",
          cardName: "Charizard",
          price: 100,
        },
      ],
    };
    const groups = pedidosToGroups([p]);
    expect(groups.map((g) => [g.kind, g.orderNumber])).toEqual([
      ["cartas-avulsas", "123"],
      ["boosters", "123"],
      ["acessorios", "123"],
    ]);
    expect(groups[0].cardItems.map((i) => i.cardName)).toEqual([
      "Pikachu ex",
      "Charizard",
    ]);
    expect(groups[2].accessoryItems).toHaveLength(1);
    expect(groups[2].cardItems).toHaveLength(0);
    // total igual ao que o resto do sistema calcula
    expect(groups.reduce((s, g) => s + orderGroupTotal(g), 0)).toBe(60 + 50 + 20 + 100);
  });

  it("não leva 'qual jogo/acessório' quando não é 'outro'", () => {
    const p = makeDraftPedido();
    p.items[0] = { ...p.items[0], otherGame: "sobrou" };
    expect(pedidosToGroups([p])[0].cardItems[0]).not.toHaveProperty("otherGame");
  });
});

describe("groupsToPedidos", () => {
  it("ida e volta mantém pedidos separados mesmo com o mesmo número (ou sem número)", () => {
    const a = makeDraftPedido("boosters");
    const b = makeDraftPedido("acessorios");
    const back = groupsToPedidos(pedidosToGroups([a, b]));
    expect(back.map((p) => p.id)).toEqual([a.id, b.id]);
    expect(back[0].items[0].kind).toBe("boosters");
    expect(back[1].items[0].kind).toBe("acessorios");
  });

  it("grupos antigos/importados são juntados pelo número do pedido", () => {
    const groups: PedidoGroup[] = [
      {
        id: "g1",
        kind: "cartas-avulsas",
        orderNumber: "77",
        cardItems: [card("x", "A")],
        accessoryItems: [],
      },
      {
        id: "g2",
        kind: "boosters",
        orderNumber: "77",
        cardItems: [card("y", "B")],
        accessoryItems: [],
      },
      {
        id: "g3",
        kind: "cartas-avulsas",
        orderNumber: "88",
        cardItems: [card("z", "C")],
        accessoryItems: [],
      },
    ];
    const pedidos = groupsToPedidos(groups);
    expect(pedidos).toHaveLength(2);
    expect(pedidos[0].orderNumber).toBe("77");
    expect(pedidos[0].items.map((i) => [i.cardName, i.kind])).toEqual([
      ["A", "cartas-avulsas"],
      ["B", "boosters"],
    ]);
  });

  it("sem grupos ou pedido vazio ganha um item em branco", () => {
    expect(groupsToPedidos([])).toHaveLength(1);
    const empty: PedidoGroup[] = [
      { id: "g", kind: "boosters", orderNumber: "", cardItems: [], accessoryItems: [] },
    ];
    expect(groupsToPedidos(empty)[0].items).toHaveLength(1);
  });

  it("pedido sem itens vira um grupo vazio (não some)", () => {
    const p: DraftPedido = { id: "p", orderNumber: "9", items: [] };
    expect(pedidosToGroups([p])).toEqual([
      {
        id: "p~cartas-avulsas",
        kind: "cartas-avulsas",
        orderNumber: "9",
        cardItems: [],
        accessoryItems: [],
      },
    ]);
  });
});
