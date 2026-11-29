import { describe, expect, it } from "vitest";
import { hyPageForPath } from "./page-key";

describe("hyPageForPath", () => {
  it.each([
    ["/", "home"],
    ["/simular-frete?coleta=fs-02", "simular"],
    ["/pedido", "montar"],
    ["/pedido/resumo", "resumo"],
    ["/pagamento", "pagamento"],
    ["/pedidos/abc", "pedido"],
    ["/pedidos/abc/confirmado", "confirmado"],
    ["/pedidos/abc/retirada", "retirada"],
    ["/pedidos/abc/ajuda", "ajuda"],
    ["/pedidos/abc/adicionar-loja", "adicionar-loja"],
    ["/login", "entrar"],
    ["/conta", "conta"],
    ["/termos", "legal"],
    ["/retirada/token", null],
    ["/admin", null],
  ])("%s → %s", (path, key) => {
    expect(hyPageForPath(path)).toBe(key);
  });
});
