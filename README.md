# DetailFlow · Pit Stop Car Detailing

PWA mobile-first de gestão de estética automotiva: quadro de pátio (Kanban), vistoria digital com fotos e assinatura, mensagens prontas no WhatsApp e aba de retorno/pós-venda.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · Lucide · Supabase (Postgres, Auth, Storage, Realtime) · Cloudflare Workers via OpenNext.

## Rotas

| Rota | O que é |
| --- | --- |
| `/` | Pátio: 4 colunas (Agendado → Vistoria/Entrada → Em execução → Pronto). No celular, desliza entre etapas; no computador, arrasta os cards. |
| `/entrada/nova` | Nova entrada ou agendamento: busca por placa, serviços com soma, pertences, fotos comprimidas, assinatura. |
| `/entrada/[id]` | Completar a vistoria de um agendado / editar vistoria. |
| `/retornos` | Clientes com manutenção (30/90/180 dias) vencendo nos próximos 7 dias + atrasados. |
| `/servicos` | Tabela de serviços, preços e prazo de retorno. |
| `/os/[id]` | Página pública da vistoria, enviada ao cliente pelo WhatsApp. |
| `/agenda` | Semana com os agendamentos e vagas por dia (capacidade em Configurações). |
| `/orcamentos` | Orçamentos: envio no WhatsApp, aprovação pelo cliente e conversão em OS. |
| `/clientes` | Ficha de cada cliente: carros, histórico, total gasto. |
| `/financeiro` | Entradas, despesas, formas de pagamento e contas a receber. |
| `/equipe` | Pessoas, % de comissão e comissão do mês por OS entregue. |
| `/estoque` | Produtos, consumo por serviço (baixa automática ao iniciar a OS) e reposição. |
| `/configuracoes` | Dados da loja, Pix, link do Google, capacidade e acessos. |
| `/orcamento/[id]` | Página pública do orçamento, com aprovar/recusar. |
| `/garantia/[id]` | Certificado de garantia imprimível. |
| `/login` | Login da equipe (e-mail e senha). |

## Supabase

Projeto `detailflow` (sa-east-1). Schema inicial em `supabase/migrations/`; as migrações seguintes (config, financeiro, equipe, estoque, orçamentos, histórico de etapas, garantia) estão no histórico de migrações do próprio projeto no Supabase.

- Só e-mails cadastrados na tabela `equipe` acessam os dados (RLS). Para liberar alguém:
  ```sql
  insert into public.equipe (email, nome) values ('fulano@email.com', 'Fulano');
  ```
  Depois a pessoa usa **Primeiro acesso** no login para criar a senha.
- Bucket `vistorias`: leitura pública por URL (os nomes são aleatórios), escrita só pela equipe.
- A página `/os/[id]` lê os dados pela função `os_publica(uuid)`, que expõe só o necessário (primeiro nome do cliente, sem telefone).

## Rodar local

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Deploy (Cloudflare Workers)

Conectado ao GitHub pelo Workers Builds:

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx opennextjs-cloudflare deploy`

Ou manual: `npm run deploy` (precisa de `wrangler login`).

Depois do primeiro deploy, coloque a URL do app em **Supabase → Authentication → URL Configuration → Site URL** para os links de confirmação de e-mail voltarem pro app.
