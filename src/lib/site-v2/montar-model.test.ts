import { describe, expect, it } from "vitest";
import { orderGroupTotal } from "@/components/sections/store-order-builder";
import {
  blankItem,
  fromGroups,
  itemMissing,
  newItem,
  newPedido,
  parseMoney,
  storeStatus,
  toGroups,
  type MPedido,
} from "./montar-model";

describe("validação do item (igual ao protótipo)", () => {
  it("item novo é 'em branco' e falta tudo", () => {
    const it = newItem();
    expect(blankItem(it)).toBe(true);
    expect(itemMissing(it)).toEqual(["nome da carta", "jogo", "preço"]);
  });
  it("acessório 'outro' pede descrição; deck box não pede jogo", () => {
    expect(itemMissing({ ...newItem("acessorios"), accessory: "outro", price: 10 })).toEqual(["descrição"]);
    expect(itemMissing({ ...newItem("deck-box"), name: "Boulder", price: 10 })).toEqual([]);
  });
  it("jogo 'outro' pede qual jogo", () => {
    expect(itemMissing({ ...newItem(), name: "X", game: "outro", price: 5 })).toEqual(["qual jogo"]);
  });
  it("status da loja", () => {
    const ok: MPedido = { id: "p", orderNumber: "", items: [{ ...newItem(), name: "A", game: "magic", price: 10 }, newItem()] };
    expect(storeStatus([ok]).status).toBe("ok");
    const warn: MPedido = { id: "q", orderNumber: "", items: [{ ...newItem(), name: "A" }] };
    expect(storeStatus([warn]).status).toBe("warn");
    expect(storeStatus([newPedido()]).status).toBe("empty");
  });
});

describe("conversão para os grupos gravados", () => {
  it("um pedido com tipos variados vira um grupo por tipo, sem itens em branco", () => {
    const p: MPedido = {
      id: "p1",
      orderNumber: " #4127 ",
      items: [
        { ...newItem("boosters"), name: "151", game: "pokemon", qty: 2, price: 30 },
        { ...newItem(), name: "Charizard", game: "pokemon", price: 100 },
        { ...newItem("acessorios"), accessory: "sleeve", name: "Matte", price: 20 },
        newItem(),
      ],
    };
    const g = toGroups([p]);
    expect(g.map((x) => [x.kind, x.orderNumber])).toEqual([
      ["cartas-avulsas", "#4127"],
      ["boosters", "#4127"],
      ["acessorios", "#4127"],
    ]);
    expect(g.reduce((s, x) => s + orderGroupTotal(x), 0)).toBe(60 + 100 + 20);
    expect(g[2].accessoryItems[0]).toMatchObject({ accessory: "sleeve", otherAccessory: "Matte" });
  });
  it("ida e volta mantém pedidos e tipos", () => {
    const p: MPedido = { id: "a", orderNumber: "1", items: [{ ...newItem("deck-box"), name: "Box", price: 9 }] };
    const back = fromGroups(toGroups([p]));
    expect(back[0].id).toBe("a");
    expect(back[0].items[0]).toMatchObject({ kind: "deck-box", name: "Box", price: 9 });
  });
});

describe("parseMoney", () => {
  it.each([
    ["12,50", 12.5],
    ["1.234,56", 1234.56],
    ["12.5", 12.5],
    ["R$ 7", 7],
    ["", 0],
  ])("%s → %s", (s, n) => expect(parseMoney(s)).toBe(n));
});
