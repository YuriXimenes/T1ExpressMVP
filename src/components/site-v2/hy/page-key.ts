/**
 * Qual tela do protótipo híbrido corresponde a cada endereço (vira o data-page do
 * wrapper `.hy`, que escolhe o CSS da página). null = página sem tela no protótipo.
 */
export type HyPage =
  | "home"
  | "simular"
  | "montar"
  | "resumo"
  | "pagamento"
  | "confirmado"
  | "pontos"
  | "para-lojas"
  | "seguranca"
  | "sobre"
  | "entrar"
  | "criar-conta"
  | "esqueci-senha"
  | "redefinir-senha"
  | "404"
  | "conta"
  | "pedido"
  | "retirada"
  | "ajuda"
  | "adicionar-loja"
  | "pesquisa"
  | "legal";

export function hyPageForPath(pathname: string): HyPage | null {
  const p = (pathname.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (p === "/") return "home";
  const parts = p.split("/").filter(Boolean);
  switch (parts[0]) {
    case "simular-frete":
      return "simular";
    case "pedido":
      return parts[1] === "resumo" ? "resumo" : "montar";
    case "pagamento":
      return "pagamento";
    case "pontos-t1":
      return "pontos";
    case "para-lojas":
      return "para-lojas";
    case "seguranca":
      return "seguranca";
    case "sobre":
      return "sobre";
    case "login":
      return "entrar";
    case "criar-conta":
      return "criar-conta";
    case "esqueci-senha":
      return "esqueci-senha";
    case "redefinir-senha":
      return "redefinir-senha";
    case "conta":
      return "conta";
    case "pesquisa":
      return "pesquisa";
    case "privacidade":
    case "termos":
      return "legal";
    case "pedidos":
      if (parts.length === 2) return "pedido";
      if (parts[2] === "confirmado") return "confirmado";
      if (parts[2] === "retirada") return "retirada";
      if (parts[2] === "ajuda") return "ajuda";
      if (parts[2] === "adicionar-loja") return "adicionar-loja";
      return null;
    default:
      return null;
  }
}

/** Telas já portadas fielmente (usam a moldura .hy). As outras seguem na moldura anterior até a vez delas. */
export const HY_READY: ReadonlySet<HyPage> = new Set<HyPage>(["simular", "montar", "resumo", "pagamento", "confirmado", "entrar", "criar-conta", "esqueci-senha", "redefinir-senha", "conta", "pedido", "retirada", "ajuda", "adicionar-loja", "pesquisa", "home", "pontos", "para-lojas", "seguranca", "sobre", "404", "legal"]);
