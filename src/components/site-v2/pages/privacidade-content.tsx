import Link from "next/link";
import { siteConfig } from "@/lib/constants";
import type { LegalSection } from "./legal-v2";

// RASCUNHO (2026-11-29): escrito a partir do que o sistema faz hoje. Precisa de revisão
// jurídica e dos dados da empresa (razão social, CNPJ, encarregado) antes de ir para produção.
// Ver docs/PUBLICACAO-LAYOUT-NOVO.md, "Decisões pendentes".

export const PRIVACIDADE_ATUALIZADA = "29 de novembro de 2026";

const mail = siteConfig.contact.email;
const Mail = () => <a href={`mailto:${mail}`}>{mail}</a>;

export const PRIVACIDADE_SECTIONS: LegalSection[] = [
  {
    id: "quem-somos",
    title: "Quem cuida dos seus dados",
    body: (
      <>
        <p>
          A <b>T1 Express</b> transporta cartas colecionáveis entre lojas parceiras e pontos de retirada no Rio de Janeiro. Somos a
          responsável (controladora) pelos dados pessoais tratados no site, conforme a Lei Geral de Proteção de Dados (Lei
          13.709/2018, a LGPD).
        </p>
        <p>
          Dúvidas ou pedidos sobre seus dados: <Mail />.
        </p>
      </>
    ),
  },
  {
    id: "dados",
    title: "Quais dados coletamos",
    body: (
      <>
        <ul>
          <li>
            <b>Cadastro:</b> nome, e-mail, telefone e, se você quiser, endereço, lojas preferidas e jogos de interesse.
          </li>
          <li>
            <b>Pedidos:</b> lojas de coleta, ponto de retirada, itens e valores que você declara, cupons, créditos, pagamentos, fotos da
            conferência na central e o histórico de cada etapa.
          </li>
          <li>
            <b>Atendimento:</b> ocorrências, mensagens trocadas com a equipe e anexos que você enviar.
          </li>
          <li>
            <b>Formulários e pesquisa:</b> indicações de loja, pedidos de parceria e respostas da pesquisa. Seu depoimento só aparece no
            site se você autorizar, com o nome do jeito que escolher.
          </li>
          <li>
            <b>Lojas, pontos e entregadores parceiros:</b> dados de cadastro da empresa e do responsável e os documentos pedidos no
            credenciamento.
          </li>
          <li>
            <b>Uso do site:</b> simulações de frete e etapas do pedido, ligadas a um código aleatório do navegador que não identifica
            você. Não usamos ferramentas de publicidade nem rastreadores de terceiros.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "uso",
    title: "Para que usamos",
    body: (
      <ul>
        <li>Criar e manter sua conta e deixar você entrar com segurança.</li>
        <li>Calcular o frete, organizar coletas, conferir os itens e entregar no ponto escolhido.</li>
        <li>Gerar o código de retirada e confirmar que o pacote foi entregue à pessoa certa.</li>
        <li>Cobrar, aplicar cupons e créditos, devolver valores e analisar pedidos de seguro.</li>
        <li>Responder ocorrências e mensagens e avisar sobre o andamento do pedido.</li>
        <li>Entender como o site é usado, de forma agregada, para melhorar preços, rotas e telas.</li>
        <li>Cumprir obrigações legais e nos defender em processos, quando necessário.</li>
      </ul>
    ),
  },
  {
    id: "bases",
    title: "Bases legais",
    body: (
      <p>
        Tratamos dados para <b>executar o serviço</b> que você contrata (art. 7º, V, da LGPD), para <b>cumprir obrigações legais</b>{" "}
        (art. 7º, II), pelo nosso <b>legítimo interesse</b> em manter o site seguro e melhorar o serviço (art. 7º, IX) e com o seu{" "}
        <b>consentimento</b> quando ele é pedido, como para publicar um depoimento (art. 7º, I). O consentimento pode ser retirado a
        qualquer momento.
      </p>
    ),
  },
  {
    id: "compartilhamento",
    title: "Com quem compartilhamos",
    body: (
      <>
        <ul>
          <li>
            <b>Lojas de coleta e ponto de retirada:</b> recebem o número do pedido, seu nome e o que for preciso para separar e entregar
            o pacote.
          </li>
          <li>
            <b>Entregadores parceiros:</b> recebem a rota e os dados dos pacotes que vão transportar.
          </li>
          <li>
            <b>Fornecedores de tecnologia:</b> hospedagem do site e banco de dados (como Vercel e Supabase) e, quando houver, o meio de
            pagamento. Alguns desses serviços guardam dados fora do Brasil, com as garantias exigidas pela LGPD.
          </li>
          <li>
            <b>Autoridades:</b> quando a lei ou uma ordem judicial exigir.
          </li>
        </ul>
        <p>Não vendemos seus dados.</p>
      </>
    ),
  },
  {
    id: "seguranca",
    title: "Como protegemos",
    body: (
      <p>
        O acesso aos dados é restrito por perfil: cada pessoa da equipe vê só o que precisa para a sua função, e as ações importantes
        ficam registradas. A conexão com o site é criptografada e cada cliente só enxerga os próprios pedidos. Nenhum sistema é
        totalmente imune a falhas; se acontecer um incidente que possa trazer risco a você, avisaremos você e a ANPD.
      </p>
    ),
  },
  {
    id: "retencao",
    title: "Por quanto tempo guardamos",
    body: (
      <p>
        Guardamos os dados enquanto sua conta estiver ativa e, depois, pelo tempo exigido por lei (por exemplo, registros fiscais e de
        acesso) ou necessário para resolver pendências, como pedidos de seguro em aberto. Em seguida, apagamos ou deixamos os dados
        anônimos.
      </p>
    ),
  },
  {
    id: "direitos",
    title: "Seus direitos",
    body: (
      <>
        <p>Pela LGPD, você pode pedir a qualquer momento:</p>
        <ul>
          <li>confirmação de que tratamos seus dados e acesso a eles;</li>
          <li>correção de dados incompletos ou desatualizados;</li>
          <li>anonimização, bloqueio ou exclusão de dados desnecessários;</li>
          <li>portabilidade dos dados;</li>
          <li>informação sobre com quem compartilhamos;</li>
          <li>retirada do consentimento e exclusão dos dados tratados com base nele.</li>
        </ul>
        <p>
          Boa parte você mesmo ajusta em <Link href="/conta">Minha conta</Link>. Para o resto, escreva para <Mail />. Você também pode
          reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies e armazenamento no navegador",
    body: (
      <>
        <p>Usamos só o necessário para o site funcionar:</p>
        <ul>
          <li>
            <b>Sessão:</b> mantém você conectado depois de entrar.
          </li>
          <li>
            <b>Preferências e rascunhos:</b> lembram escolhas da tela e o pedido que você está montando.
          </li>
          <li>
            <b>Código do navegador:</b> um número aleatório para contar simulações e etapas do pedido sem identificar você.
          </li>
        </ul>
        <p>
          Não usamos cookies de publicidade nem de terceiros. Se você apagar os dados do navegador, só precisa entrar de novo.
        </p>
      </>
    ),
  },
  {
    id: "menores",
    title: "Menores de idade",
    body: (
      <p>
        Para criar uma conta e fazer pedidos é preciso ter 18 anos ou a autorização de um responsável, que responde pelo uso da conta.
      </p>
    ),
  },
  {
    id: "mudancas",
    title: "Mudanças nesta política",
    body: (
      <p>
        Podemos atualizar esta política quando o serviço mudar. A data no topo mostra a última versão; mudanças importantes serão
        avisadas no site ou por e-mail.
      </p>
    ),
  },
];
