# O que falta fazer — T1 Express

Lista única de tudo o que ainda precisa ser feito: subidas de SQL, configurações, decisões e funcionalidades que ficaram de fora.
Situação em **29/11/2026**: o staging está completo, com o layout novo igual ao protótipo híbrido. A produção não foi tocada.

O passo a passo do dia da troca, com cada caixinha de conferência, está em [`PUBLICACAO-LAYOUT-NOVO.md`](PUBLICACAO-LAYOUT-NOVO.md). Este arquivo resume esse passo a passo e junta o resto.

Legenda: 🔴 obrigatório antes de abrir para clientes · 🟡 importante · 🟢 melhoria.

---

## 1. Subidas de SQL no banco de produção 🔴

Onde rodar: Supabase do projeto de **produção** › SQL Editor. Quem roda: você, no dia da publicação. Rode **antes** de publicar o código.

Faça uma migração por vez, nesta ordem:

1. Cole e rode o teste `supabase/tests/00NN_teste_para_sql_editor.sql`.
2. Confira que ele termina com `RESULTADO DO TESTE: X de X checagens OK`. O erro no fim do teste é proposital: ele desfaz tudo.
3. Só então cole e rode a migração `supabase/migrations/00NN_….sql`.

| Ordem | Arquivo | O que faz | Para desfazer |
|---|---|---|---|
| 1 | `0027_store_suggestion_fields.sql` | Campos novos da indicação de loja (Instagram/site, nome e e-mail de quem indicou) | `rollback/0027_down.sql` |
| 2 | `0028_order_schedule.sql` | Data prevista do pedido pela regra seg/qua/sex | `rollback/0028_down.sql` |
| 3 | `0029_customer_cancel.sql` | O cliente cancela até "Aguardando coleta" (motivo obrigatório; o crédito volta; pedido pago gera reembolso em Despesas) | `rollback/0029_down.sql` |
| 4 | `0030_order_ratings.sql` | Avaliação do pedido (nota de 1 a 5 + comentário; admin › Avaliações) | `rollback/0030_down.sql` |
| 5 | `0031_newsletter.sql` | "Avise-me" do rodapé (admin › Formulários › Newsletter) | `rollback/0031_down.sql` |

- Depois de aplicar, confira em admin › **Sistema › Integrações** que a versão do banco é **0031**.
- Todas essas migrações só acrescentam. O site atual continua funcionando com elas aplicadas.
- No staging, as cinco já estão aplicadas.

---

## 2. Dia da publicação (resumo) 🔴

Detalhes e caixinhas de conferência em `PUBLICACAO-LAYOUT-NOVO.md`.

1. **Backup:** exportar o banco de produção e anotar qual publicação está no ar na Vercel.
2. **SQL:** as subidas da seção 1.
3. **Código:** merge de `staging` em `master`, com o seu OK, e criar a marca `site-v2`.
4. **Vercel (Production):** criar `SITE_V2_AREAS` e fazer Redeploy depois de cada mudança.
   - Por partes: `home,pontos,para-lojas,seguranca,sobre` → depois `acesso,conta` → depois `pedido` → depois `pos-pedido`.
   - `legal` só depois da revisão jurídica (item 3.3).
5. **Conferências:** a lista da seção 6 do outro documento.
6. **Se der errado:** tirar a área da variável, ou fazer "Promote" da publicação anterior na Vercel.

---

## 3. Antes de abrir para clientes de verdade 🔴

### 3.1 Pagamento de verdade (gateway)
- **Hoje o pagamento é simulado, em produção e no staging.** O Pix mostra um código ilustrativo e o cartão não é cobrado. Ao clicar em "Já paguei" ou "Pagar", o pedido passa a "pago" sem nenhum dinheiro entrar.
- **O que precisa:**
  - escolher o meio de pagamento (Mercado Pago, Pagar.me, Stripe ou Asaas, por exemplo);
  - criar a conta da empresa no meio de pagamento escolhido;
  - integrar Pix (QR real e confirmação automática) e cartão;
  - fazer o pedido só virar "pago" quando o meio de pagamento confirmar;
  - fazer o reembolso automático nos cancelamentos.
- **Depende disso:** "Adicionar crédito" (4.1) e o reembolso real de pedidos pagos cancelados. Hoje o reembolso fica como "a pagar" em admin › Financeiro › Despesas e a equipe devolve à mão.

### 3.2 E-mail próprio (SMTP)
- Hoje os e-mails de cadastro e de "esqueci a senha" saem pelo envio padrão do Supabase, que tem limite baixo de envios por hora e cai em spam.
- **O que precisa:** um serviço de e-mail (Resend, SendGrid ou Amazon SES, por exemplo) com o domínio da T1, configurado no Supabase › Authentication › SMTP.

### 3.3 Textos legais
- `/privacidade` e `/termos` estão prontos como **rascunho**, escritos a partir das regras que o sistema aplica de verdade.
- **Falta:**
  - revisão jurídica;
  - razão social e CNPJ;
  - nome e contato do encarregado de dados (DPO).
- Arquivos: `src/components/site-v2/pages/privacidade-content.tsx` e `termos-content.tsx`.
- Só depois disso, ligar a área `legal` em produção.

### 3.4 Dados de contato que parecem provisórios
- Telefone `0800 123 4567`, e-mail `contato@t1express.com.br`, horário "Seg a sáb · 9h às 19h" e o perfil `@t1express`.
- Aparecem no rodapé, em Precisa de ajuda?, em Segurança, na 404 e nas páginas legais.
- Confirmar ou trocar em `src/lib/constants.ts` (um lugar só).

### 3.5 Horário dos pontos de retirada
- Preencher em admin › Pontos.
- Sem isso, o detalhe do pedido, a tela de retirada e Pontos T1 mostram "Horário não informado. Confirme com a loja antes de ir."

---

## 4. Funcionalidades que ficaram de fora (precisam de desenvolvimento)

### 4.1 Adicionar crédito 🟡 (depende do gateway, item 3.1)
- **No protótipo:** botão "Adicionar crédito" em Minha conta › Crédito. Abre um pop-up com:
  - valores prontos (R$ 20, R$ 50, R$ 100) ou outro valor de R$ 10 a R$ 1.000;
  - forma de pagamento (Pix ou cartão);
  - a frase "O crédito fica guardado na sua conta e abate do total dos próximos fretes. Não vence."
- **Por que ficou de fora:** sem pagamento de verdade, o cliente ganharia crédito de graça.
- **O que precisa:**
  1. o gateway funcionando (3.1);
  2. uma migração nova para registrar recargas no extrato de crédito (`customer_credits`, da 0023): uma função que só lança o crédito depois da confirmação do pagamento, e o tipo de lançamento "recarga";
  3. o pop-up do protótipo em `src/components/site-v2/hy/conta.tsx`, que já tem o painel de crédito;
  4. no admin, ver as recargas em Financeiro;
  5. revisar os Termos: crédito não vence, não é transferível, não vira dinheiro e o que acontece se a pessoa pedir reembolso de uma recarga (regra do CDC: arrependimento em 7 dias).

### 4.2 Avisos por WhatsApp e e-mail a cada etapa 🟡
- **No protótipo:** chaves "Avisos por WhatsApp" e "Avisos por e-mail" em Minha conta › Configurações.
- **Hoje o sistema não manda esses avisos.** As chaves ficaram de fora e as frases que prometiam aviso foram trocadas por "Acompanhe cada etapa por aqui / em Minha conta".
- **O que precisa:**
  - e-mail: depende do SMTP (3.2);
  - WhatsApp: API oficial (Meta Cloud API ou um provedor como Z-API ou Twilio), com modelos de mensagem aprovados.
  - Depois, um disparo a cada mudança de etapa e as chaves de preferência (com migração para guardar a escolha do cliente).

### 4.3 Cliente encerrar a própria ocorrência 🟢
- O protótipo tem "Encerrar ocorrência" para o cliente. Hoje o banco só deixa a equipe encerrar.
- **O que precisa:** uma migração que permita ao dono da ocorrência marcá-la como encerrada, e o botão na tela de ajuda.

### 4.4 Pagar a loja adicionada num pop-up 🟢
- No protótipo, a cobrança de uma loja adicionada depois é paga num pop-up dentro do pedido. No site, ela vai para a tela de Pagamento.
- Funciona igual. É só diferença de visual. Vale refazer junto com o gateway.

### 4.5 QR code da tela de retirada 🟡 (decisão)
- A tela de retirada mostra um QR **ilustrativo**, como no protótipo, com a legenda "QR ilustrativo · o atendente pode digitar o código". Ele não é lido por nenhum sistema.
- A frase "ou lê o QR" foi tirada das instruções.
- **Decidir:**
  - (a) tirar o QR e deixar só o código de 6 dígitos; ou
  - (b) fazer um QR real que a loja lê no sistema dela. Precisa mudar a tela da loja (`/retirada/[token]`) para aceitar a leitura.

### 4.6 Sugerir o ponto de retirada pelo endereço 🟢
- O protótipo dizia que o endereço do cliente servia para "sugerir o ponto mais perto". O site ainda não faz isso, e o texto foi trocado por "Ajuda a T1 a planejar pontos de retirada perto de você".
- Se quiser a função: no Simular, pré-selecionar o ponto mais próximo do CEP cadastrado.

### 4.7 Mapa do ponto no detalhe do pedido 🟢
- O detalhe do pedido mostra um mapa **ilustrativo** (desenho, com a legenda "Mapa ilustrativo"), como no protótipo. O botão "Como chegar" abre o Google Maps de verdade.
- Se quiser: trocar pelo mapa real (o mesmo da Home e de Pontos T1).

### 4.8 Número do pedido mais amigável 🟢 (opcional)
- Hoje o número que o cliente e a equipe veem (por exemplo **#7A729E21**) é formado pelos 8 primeiros caracteres da identificação do pedido no banco. Ele é o mesmo no site, no admin, no extrato de crédito e em Precisa de ajuda?.
- O protótipo usava um número inventado, sequencial e só com números (**T1-44051**), mais fácil de falar ao telefone ou no balcão.
- **O que precisa, se quiser:**
  1. migração nova: uma sequência no banco e a coluna do número em `orders`, preenchendo os pedidos antigos;
  2. trocar a função `orderCode` (`src/components/site-v2/conta/order-card.tsx`) e os outros pontos que montam o número (admin, extrato de crédito, ocorrências, etiqueta);
  3. a busca de pedido no admin aceitar os dois formatos, para os pedidos antigos.
- Não é necessário para publicar.

---

## 5. Conteúdo e decisões

- 🟡 **Depoimentos da Home ("Quem já usa"):** hoje são ilustrativos e aparecem sem aviso, por decisão sua de 29/11. Inclui "Ana Lúcia R., Lojista parceira · Tijuca". Trocar pelos reais em `src/lib/site-v2/testimonials.ts`. Os depoimentos autorizados na Pesquisa aparecem em admin › Pesquisa.
- 🟡 **Redes sociais:** passar os perfis reais. Hoje aparecem como "em breve".
- 🟢 **Pesquisa:** usa as perguntas reais (cerca de 8 minutos, por isso o topo diz "8 minutos", e não os "3 minutos" do protótipo), com o visual do protótipo. O admin › Pesquisa depende dessas perguntas.
- 🟢 **Aviso de cookies:** saiu, porque o protótipo não tem e o site só usa o armazenamento essencial do navegador. Se o jurídico pedir, ele volta.
- 🟢 **Domínio próprio:** quando houver, criar `NEXT_PUBLIC_SITE_URL` em Production. Isso acerta os links de compartilhamento, o sitemap e o canonical.
- 🟢 **Promessas operacionais a confirmar com a operação.** Os textos dizem:
  - "o ponto confere o lacre ao receber";
  - "divergência? a loja e você são avisados antes de seguir";
  - "a loja acompanha quando o pedido chegou ao cliente";
  - "o entregador só abre o pacote na central".
  - Se alguma não for verdade no dia a dia, ajustar o texto (Segurança e Para lojas).

---

## 6. Depois da publicação

- Observar 48 h entre uma área e outra: erros em admin › Sistema, pedidos e funil.
- **Depois de 4 semanas estável:** apagar o código do site antigo (as telas v1) e a chave `SITE_V2_AREAS`.
- Apagar os tokens usados na montagem do staging: `SUPABASE_ACCESS_TOKEN` (supabase.com › Account › Tokens) e `VERCEL_TOKEN` (vercel.com › Account › Tokens), e as linhas deles no `.env.local`.

---

## 7. Feito em 29/11 (para referência)

- Todas as telas do site, no computador e no celular, iguais ao protótipo híbrido, com os dados e as regras reais.
- Revisão de linguagem, com o texto de todas as telas lido. Corrigido:
  - promessas de aviso por e-mail/WhatsApp que o sistema não cumpre;
  - a explicação do crédito (pedido pago cancelado gera reembolso, não crédito);
  - "0 loja(s) × R$ 0,00" na tela de adicionar loja;
  - exemplo de número de pedido no formato antigo (T1-48217 → #4F2A9C17);
  - "valores ilustrativos" no Simular (agora "estimativas de mercado");
  - o texto do endereço em Configurações;
  - "ou lê o QR" na retirada.
