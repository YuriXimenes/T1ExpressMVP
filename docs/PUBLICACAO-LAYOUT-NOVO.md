# Publicação do layout novo em produção

Tudo o que é preciso fazer **no dia de levar o layout novo do staging para produção**. Enquanto esse dia não chega, nada daqui deve ser feito: produção continua como está e o staging é onde testamos.

Este arquivo é atualizado ao fim de cada fase.

A lista completa do que falta (inclusive o que não é do dia da troca, como pagamento de verdade e "Adicionar crédito") está em [`O-QUE-FALTA-FAZER.md`](O-QUE-FALTA-FAZER.md).

---

## 1. Situação das fases

| Fase | O que entra | Área na chave `SITE_V2_AREAS` | Migração | No staging |
|---|---|---|---|---|
| F1 | Base visual (cores, fonte, cabeçalho, rodapé) | (nenhuma) | — | ✅ |
| F2 | Home, Pontos T1, Para lojas, Segurança, Sobre, 404, Indique uma loja | `home`, `pontos`, `para-lojas`, `seguranca`, `sobre` | 0027 | ✅ |
| F3 | Entrar, Criar conta, Esqueci/Redefinir senha, Minha conta, Pesquisa | `acesso`, `conta` | — | ✅ |
| F4 | Simular, Montar, Resumo, Pagamento, Pedido confirmado | `pedido` | 0028 | ✅ |
| F5 | Detalhe do pedido, código de retirada, Precisa de ajuda?, Adicionar loja, cancelar | `pos-pedido` | 0029 | ✅ |
| F6 | "Quem já usa" na Home, Privacidade, Termos, aviso de cookies, SEO (títulos, descrições, imagem de compartilhamento, sitemap) e acessibilidade | `legal` (Privacidade, Termos, aviso de cookies) | — | ✅ |
| Opcionais | Montador com "tipo por item" (cada item escolhe carta, booster, deck box ou acessório) e avaliação do pedido (nota de 1 a 5 + comentário; admin › Avaliações) | `pedido`, `pos-pedido` (já existentes) | 0030 | ✅ |
| Port fiel | Todas as telas acima refeitas para ficarem **iguais** ao protótipo híbrido (mesmo HTML e CSS do protótipo, com os dados e as regras reais), no computador e no celular. Pop-up "Quero ser um Ponto T1" do protótipo; resumo de privacidade em Segurança; "Avise-me" do rodapé grava os e-mails (admin › Formulários › Newsletter) | as mesmas áreas (nenhuma nova) | 0031 | ✅ |
| F6b | Limpeza do código antigo | — | — | depois de 4 semanas em produção |

---

## 2. Banco de produção (Supabase › SQL Editor)

Aplicar **na ordem**, uma de cada vez, **antes** de publicar o código. Para cada uma:

1. Colar o teste `supabase/tests/00NN_teste_para_sql_editor.sql`.
2. Conferir que ele termina com `RESULTADO DO TESTE: X de X checagens OK`. O erro no fim é proposital e desfaz tudo.
3. Só então colar e rodar a migração `supabase/migrations/00NN_….sql`.

| Ordem | Migração | O que faz | Se precisar desfazer |
|---|---|---|---|
| 1 | `0027_store_suggestion_fields.sql` | Campos novos da indicação de loja (Instagram/site, nome e e-mail de quem indicou) | `rollback/0027_down.sql` |
| 2 | `0028_order_schedule.sql` | Data prevista pela regra seg/qua/sex (`pay_order`) | `rollback/0028_down.sql` |
| 3 | `0029_customer_cancel.sql` | Cliente cancela até "Aguardando coleta" (motivo obrigatório; crédito volta; pedido pago gera reembolso "a pagar" em Despesas) | `rollback/0029_down.sql` |
| 4 | `0030_order_ratings.sql` | Avaliação do pedido pelo cliente (tabela `order_ratings` e função `rate_order`); a equipe vê em admin › Avaliações | `rollback/0030_down.sql` (apaga as avaliações) |
| 5 | `0031_newsletter.sql` | "Avise-me" do rodapé (tabela `newsletter_signups` e função `subscribe_newsletter`); a equipe vê em admin › Formulários › Newsletter | `rollback/0031_down.sql` (apaga os inscritos) |

Depois de aplicar, confirme no admin, em **Sistema › Integrações**, que a versão do banco é igual à esperada (hoje `0031`).

Todas as migrações só acrescentam. O site antigo continua funcionando com elas aplicadas, então aplicar antes não quebra nada.

---

## 3. Backup antes de publicar

- [ ] Exportar o banco de produção (Supabase › Database › Backups, ou dump) e guardar fora do computador.
- [ ] Conferir que a marca `site-atual-v1` e a branch `backup/site-atual-v1` existem no GitHub (já criadas em 2026-11-28).
- [ ] Anotar qual publicação está no ar na Vercel (aba Deployments, a marcada como Production), para o "Promote" de volta.

---

## 4. Código (GitHub)

- [ ] Fazer o merge da branch `staging` em `master`, com o seu OK. A Vercel publica sozinha.
- [ ] Criar a marca `site-v2` no commit publicado.

Ao chegar em produção, o código novo **não muda nada sozinho**: sem a chave `SITE_V2_AREAS` em Production, o site continua com a cara atual. Isso permite publicar o código, conferir e só depois ligar as áreas.

---

## 5. Vercel (configuração de Production)

- [ ] Criar a variável **`SITE_V2_AREAS`** no ambiente **Production**.
  - Por partes (recomendado): `home,pontos,para-lojas,seguranca,sobre` → observar → acrescentar `acesso,conta` → observar → acrescentar `pedido` → observar → acrescentar `pos-pedido`.
  - `legal` **só depois da revisão dos textos** de Privacidade e Termos (ver seção 8). Sem ela, `/privacidade` e `/termos` dão 404 e os links do rodapé levam ao resumo em Segurança (`/seguranca#privacidade`, `#termos`, `#cookies`).
  - De uma vez: `todas`.
- [ ] **Redeploy** depois de cada mudança da variável (ela é lida na hora do build).
- [ ] (Opcional) Se houver domínio próprio, criar `NEXT_PUBLIC_SITE_URL=https://seu-dominio` em Production. Sem ela, links de compartilhamento, sitemap e canonical usam `t1-express-mvp.vercel.app`.
- [ ] Já existem e **não mexer**: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Production = banco de produção) e `NEXT_PUBLIC_APP_ENV=production`.

---

## 6. Conferências depois de ligar cada área (em produção)

- [ ] Home: números (lojas, preços, "Até Nx") batem com o admin; mapa dos pontos aparece.
- [ ] Indique uma loja: enviar uma indicação de teste e conferir em admin › Formulários (com Instagram, nome e e-mail). Depois marcar como contatada.
- [ ] Para lojas › "Quero ser parceiro": o pop-up abre, mostra os erros ao enviar vazio e, preenchido, aparece em admin › Formulários › "Quero ser um Ponto T1" (One Piece e Digimon entram como "Outro" com o nome).
- [ ] Rodapé › "Avise-me": deixar um e-mail de teste e conferir em admin › Formulários › Newsletter.
- [ ] Pesquisa (`/pesquisa`, com um cliente que já fez pedido): as etapas aparecem com as opções do protótipo; ao concluir, as respostas aparecem em admin › Pesquisa.
- [ ] Mudar um preço no admin › Preços › "Atualizar no site" → Home, Segurança e Simular mostram o valor novo.
- [ ] Entrar, sair, criar conta, esqueci a senha (o link do e-mail abre "Nova senha").
- [ ] Minha conta: 4 abas, extrato de crédito, configurações salvando.
- [ ] Simular → Montar → Resumo → Pagar → Pedido confirmado, com um pedido de teste seu. Conferir em admin › Pedidos que:
  - o total gravado é igual ao da tela;
  - a data prevista é igual à da tela (seg/qua/sex).
- [ ] Detalhe do pedido, código de retirada (`/pedidos/[id]/retirada`), Precisa de ajuda? ("Prorrogar guarda" abre com a mensagem pronta) e Adicionar loja com a cobrança.
- [ ] Montar com **tipo por item**: num mesmo pedido da loja, uma carta, um booster e um acessório. No Resumo e no detalhe os itens aparecem agrupados pelo número do pedido, com o tipo ao lado; em admin › Pedidos o pedido mostra um bloco por tipo, com o mesmo número.
- [ ] Avaliação: num pedido de teste concluído, dar a nota e o comentário; conferir em admin › Gestão de pedidos › **Avaliações** (média, distribuição, filtro por ponto) e no detalhe do pedido no admin ("Avaliação do cliente"). Em Minha conta › Histórico aparece "Avaliar entrega" ou "Sua nota".
- [ ] Perfis da equipe: quem tem "Pedidos › Ver" enxerga Avaliações; os demais não.
- [ ] Cancelar um pedido de teste ainda "Aguardando coleta": aparece cancelado com o motivo; se pago, o reembolso aparece em admin › Financeiro › Despesas (marcar como pago ou cancelar depois).
- [ ] O QR da etiqueta continua abrindo `/retirada/[token]` (tela da loja), que não mudou.
- [ ] Admin › Plataforma › Indicadores: a simulação aparece com as etapas "continuou", "página do pedido" e "pedido".
- [ ] Celular: Home, Simular e Minha conta sem rolagem lateral.
- [ ] Home: seção "Quem já usa" com os logos e os números certos.
- [ ] Compartilhar o link da Home no WhatsApp: aparece a imagem azul da T1 (pode levar alguns minutos por causa do cache do WhatsApp).
- [ ] `/robots.txt` libera o site, bloqueia `/admin`, `/loja`, `/entregador` e aponta o sitemap; `/sitemap.xml` lista as páginas públicas.
- [ ] Com `legal` ligada: `/privacidade` e `/termos` abrem e os links do rodapé apontam para elas. (O aviso de cookies saiu no port fiel: o protótipo não tem, e o site só usa o armazenamento essencial.)
- [ ] Sistema interno, área da loja e área do entregador continuam iguais.

---

## 7. Como voltar se algo der errado

| Nível | O que fazer | Tempo |
|---|---|---|
| 1 · uma área | Tirar o nome da área de `SITE_V2_AREAS` (Production) e Redeploy | 2–3 min |
| 2 · site inteiro | Vercel › Deployments › publicação anterior › **Promote to Production** | segundos |
| 3 · código de antes | Apontar a Vercel para a branch `backup/site-atual-v1` (ou reverter o merge) e publicar | minutos |
| 4 · banco | Rodar o `rollback/00NN_down.sql` da migração (de trás para frente) | minutos |

Em geral não é preciso desfazer o banco: o site antigo funciona com as migrações aplicadas.

---

## 8. Pendências e decisões em aberto (resolver antes ou logo depois)

- [ ] **Horário dos pontos de retirada:** preencher em admin › Pontos (sem isso, Pontos T1 e o Resumo mostram "Não informado").
- [ ] **Redes sociais:** passar os perfis reais (hoje aparecem como "em breve").
- [ ] **Privacidade e Termos (rascunho pronto no staging):** os textos foram escritos a partir das regras que o sistema aplica hoje (preços, seguro, guarda, cancelamento, dados coletados). **Antes de ligar `legal` em produção:** revisão jurídica e completar razão social, CNPJ e o encarregado de dados (DPO). Textos em `src/components/site-v2/pages/privacidade-content.tsx` e `termos-content.tsx`.
- [ ] **Contato do rodapé:** o telefone `0800 123 4567` e o e-mail `contato@t1express.com.br` (também citados nas páginas legais) parecem provisórios. Confirmar ou trocar em `src/lib/constants.ts`.
- [ ] **Depoimentos da Home:** hoje são ilustrativos (sem aviso, por decisão de 2026-11-29). Trocar pelos reais em `src/lib/site-v2/testimonials.ts` (os autorizados na Pesquisa aparecem em admin › Pesquisa).
- [x] **"Tipo por item" no montador:** feito no layout novo (sem mudança no banco). O montador do site atual continua com o tipo por pedido até a área `pedido` ser ligada.
- [x] **Pagamento "nada a pagar"** (crédito/cupom cobrem tudo): a tela de pagamento mostra "Nada a pagar" e confirma o pedido direto.
- [x] **Newsletter do rodapé:** o "Avise-me" grava os e-mails (0031); lista em admin › Formulários › Newsletter, com botão para copiar todos.
- [x] **Avaliação do pedido** (0030): feita. Depois de algumas semanas, as avaliações boas podem virar os depoimentos reais da Home (pedir autorização ao cliente antes).
- [ ] **Diferenças do port fiel que dependem de decisão** (o resto é igual ao protótipo):
  - "Adicionar crédito" em Minha conta não entrou: sem pagamento de verdade, daria crédito de graça.
  - As chaves de aviso por WhatsApp/e-mail em Configurações não entraram: o sistema ainda não manda esses avisos (as frases do protótipo que prometiam aviso foram trocadas por "Acompanhe cada etapa").
  - A tela de retirada mostra um QR ilustrativo, como no protótipo: tirar ou fazer um QR real (ver `O-QUE-FALTA-FAZER.md`, item 4.5).
  - O cliente não encerra a ocorrência (o banco só deixa a equipe encerrar).
  - A cobrança de loja adicionada depois é paga na tela de Pagamento, não num pop-up.
  - A Pesquisa usa as perguntas reais (8 minutos), das quais o admin › Pesquisa depende; o visual é o do protótipo.
  - A busca de CEP em Configurações usa o ViaCEP de verdade.
  - Ficaram de fora os itens só de teste do protótipo (faixa "Protótipo", cupons e cartões de teste, botão "Avançar etapa").
- [ ] **Pagamento de verdade** (gateway) e **e-mail próprio** (SMTP): fora do plano, mas necessários antes de divulgar.

---

## 9. Depois da publicação

- [ ] Observar 48 h entre uma área e outra (erros em admin › Sistema, pedidos, funil).
- [ ] Depois de **4 semanas** estável: apagar o código antigo das áreas (F6) e a chave `SITE_V2_AREAS`.
- [ ] Apagar os tokens usados na montagem do staging: `SUPABASE_ACCESS_TOKEN` (supabase.com › Account › Tokens) e `VERCEL_TOKEN` (vercel.com › Account › Tokens), e as linhas deles no `.env.local`.

---

## O que é só do staging (não vai para produção)

- O selo "Ambiente de testes", o bloqueio do Google e a página `/previa-v2` só aparecem com `NEXT_PUBLIC_APP_ENV=staging`. Em produção ficam desligados sozinhos.
- O banco de staging (`t1-express-staging`), as contas de teste e os pedidos de teste ficam só lá.
