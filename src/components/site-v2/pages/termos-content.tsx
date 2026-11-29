import Link from "next/link";
import { siteConfig } from "@/lib/constants";
import { brlShort } from "@/lib/site-v2/home-data";
import type { LegalSection } from "./legal-v2";

// RASCUNHO (2026-11-29): escrito a partir das regras que o sistema aplica hoje (preços,
// seguro, guarda, cancelamento). Precisa de revisão jurídica e dos dados da empresa antes
// de ir para produção. Ver docs/PUBLICACAO-LAYOUT-NOVO.md, "Decisões pendentes".

export const TERMOS_ATUALIZADOS = "29 de novembro de 2026";

const mail = siteConfig.contact.email;

export function termosSections({
  first,
  extra,
  coverage,
  guardDays,
}: {
  first: number;
  extra: number;
  coverage: number;
  guardDays: number;
}): LegalSection[] {
  return [
    {
      id: "servico",
      title: "O serviço",
      body: (
        <>
          <p>
            A <b>T1 Express</b> busca as compras que você fez em lojas parceiras, confere os itens, junta tudo num pacote lacrado e
            entrega num ponto de retirada escolhido por você, no Rio de Janeiro.
          </p>
          <p>
            A T1 faz o transporte. A compra das cartas é entre você e cada loja: preço, estoque, estado das cartas, troca e nota fiscal
            da compra são combinados diretamente com a loja.
          </p>
          <p>Ao criar uma conta ou fazer um pedido, você concorda com estes termos.</p>
        </>
      ),
    },
    {
      id: "conta",
      title: "Sua conta",
      body: (
        <ul>
          <li>Use dados verdadeiros e mantenha seu e-mail e telefone atualizados: é por eles que avisamos sobre o pedido.</li>
          <li>A senha é pessoal. Pedidos feitos com a sua conta são de sua responsabilidade.</li>
          <li>É preciso ter 18 anos ou a autorização de um responsável.</li>
        </ul>
      ),
    },
    {
      id: "pedido",
      title: "Como funciona um pedido",
      body: (
        <ul>
          <li>
            <b>Montar:</b> você escolhe as lojas de coleta e o ponto de retirada e lista os itens com o valor de cada um.
          </li>
          <li>
            <b>Pagar:</b> o valor total aparece antes do pagamento. O pedido só entra na rota depois de pago.
          </li>
          <li>
            <b>Coleta e conferência:</b> buscamos os itens nas lojas e conferimos tudo na central, com fotos, contra a lista do pedido.
            Se faltar algo ou houver diferença, avisamos você.
          </li>
          <li>
            <b>Retirada:</b> quando o pacote chega ao ponto, você recebe um código de 6 dígitos. O pacote é entregue a quem apresentar o
            código: não o compartilhe.
          </li>
        </ul>
      ),
    },
    {
      id: "precos",
      title: "Preços e pagamento",
      body: (
        <>
          <p>
            O frete custa {brlShort(first)} pela primeira loja e {brlShort(extra)} por loja adicional no mesmo pedido, com seguro de{" "}
            {brlShort(coverage)} incluso. Cobertura extra, cupons e créditos aparecem no resumo antes de pagar.
          </p>
          <p>
            Se você adicionar uma loja ou mais itens depois de pagar, a diferença aparece na página do pedido para você pagar.
          </p>
          <p>Os preços podem mudar, mas valem sempre os que aparecem no momento em que você paga.</p>
        </>
      ),
    },
    {
      id: "itens",
      title: "O que pode ser enviado",
      body: (
        <>
          <p>
            Cartas colecionáveis, boosters, caixas lacradas e acessórios de jogos de cartas comprados nas lojas parceiras.
          </p>
          <p>
            Não transportamos dinheiro, joias, produtos ilegais, perigosos ou falsificados. Se identificarmos algo assim, o item não segue
            na rota e o pedido pode ser cancelado.
          </p>
        </>
      ),
    },
    {
      id: "seguro",
      title: "Valor declarado e seguro",
      body: (
        <>
          <p>
            O valor que você declara para cada item define a cobertura. Todo pedido tem {brlShort(coverage)} de cobertura inclusos;
            acima disso, você pode contratar cobertura extra, calculada em múltiplos de R$ 100.
          </p>
          <ul>
            <li>Declare o valor real: em caso de perda ou dano no transporte, a indenização vai até o valor declarado e coberto.</li>
            <li>
              Problemas devem ser comunicados em <b>Precisa de ajuda?</b>, na página do pedido, com fotos quando possível. A equipe
              analisa usando as fotos da conferência e o histórico do pedido.
            </li>
            <li>O seguro não cobre defeitos de fabricação nem o estado da carta no momento da compra na loja.</li>
          </ul>
        </>
      ),
    },
    {
      id: "retirada",
      title: "Prazo de retirada",
      body: (
        <p>
          O ponto guarda o pacote por cerca de {guardDays} dias depois que ele chega (o prazo exato aparece na tela de retirada). Precisa
          de mais tempo? Peça a prorrogação em <b>Precisa de ajuda?</b> antes do fim do prazo. Se o pacote não for retirado, entraremos
          em contato para combinar uma nova retirada ou a devolução, e custos adicionais podem ser cobrados.
        </p>
      ),
    },
    {
      id: "cancelamento",
      title: "Cancelamento e reembolso",
      body: (
        <ul>
          <li>
            Você pode cancelar pelo site enquanto o pedido estiver <b>aguardando pagamento</b> ou <b>aguardando coleta</b>. Depois que a
            T1 sai para coletar, fale com a gente em <b>Precisa de ajuda?</b>.
          </li>
          <li>Créditos usados no pedido voltam para a sua conta na hora.</li>
          <li>Se o pedido já estava pago, a equipe devolve o valor pelo mesmo meio de pagamento.</li>
          <li>A T1 pode cancelar um pedido que não possa ser atendido (por exemplo, loja fechada ou item proibido), com devolução do que foi pago.</li>
        </ul>
      ),
    },
    {
      id: "responsabilidades",
      title: "Responsabilidades",
      body: (
        <>
          <p>
            Respondemos pelos itens desde a coleta na loja até a entrega no ponto, nos limites do valor declarado e coberto. Não
            respondemos por atrasos causados por fatos fora do nosso controle, como bloqueios de vias, eventos climáticos ou loja
            fechada no horário da coleta; nesses casos, avisamos e reprogramamos.
          </p>
          <p>Nada nestes termos limita os seus direitos pelo Código de Defesa do Consumidor.</p>
        </>
      ),
    },
    {
      id: "privacidade",
      title: "Seus dados",
      body: (
        <p>
          O uso dos seus dados está explicado na <Link href="/privacidade">Política de Privacidade</Link>.
        </p>
      ),
    },
    {
      id: "mudancas",
      title: "Mudanças e contato",
      body: (
        <>
          <p>
            Podemos atualizar estes termos. A data no topo mostra a versão em vigor; pedidos já pagos seguem as regras da época do
            pagamento.
          </p>
          <p>
            Dúvidas: <a href={`mailto:${mail}`}>{mail}</a>. Estes termos seguem a lei brasileira.
          </p>
        </>
      ),
    },
  ];
}
