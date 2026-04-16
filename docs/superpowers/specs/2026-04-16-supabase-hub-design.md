# supabase-hub — Design Doc

**Data:** 2026-04-16
**Autor:** Ivan
**Status:** Proposto

## Objetivo

Construir um dashboard centralizado que unifica **múltiplas contas Supabase** do Ivan em um único ponto de visualização e análise. O hub deve permitir descoberta automática de organizações e projetos dentro de cada conta e consolidar três categorias de análise:

- **Inventário/overview:** listar contas, orgs e projetos, com status, região, plano, tamanho do DB e usuários
- **Custos & billing:** consolidar faturas e uso por projeto
- **Uso de produto:** auth users, storage, edge invocations, crescimento de tabelas

O projeto espelha o padrão do `stripe-hub`: cadastrar "contas" de um provedor (Supabase) via credencial única e agregar métricas.

## Não-objetivos

- Multi-usuário / compartilhamento com terceiros (single-user, só o Ivan)
- Executar queries arbitrárias dentro dos projetos-cliente (sem service role keys)
- Replicar dados das tabelas de negócio dos clientes (só metadata/uso)
- Forensics histórico minuto-a-minuto (histórico diário é suficiente)
- Alertas em tempo real (fora de escopo do V1)

## Decisões de alto nível

| Área | Decisão |
|---|---|
| Autenticação Supabase | **1 Personal Access Token (PAT) por conta Supabase.** O hub descobre orgs/projetos automaticamente via Management API |
| Frequência dos dados | **Background sync** (pg_cron diário 03:00 BRT) + botão "Sincronizar agora" |
| Stack | Vite + React + TypeScript + Tailwind + shadcn-ui (igual `stripe-hub`) + Supabase (Postgres + Edge Functions + pg_cron) + Vercel |
| Modelo de dados | **Snapshot simples** — 1 linha atual por projeto (sobrescreve) + `metric_history` diário para séries temporais |
| Escopo multi-user | Single-user com RLS preparada para futura expansão |
| Criptografia de PATs | Extensão `supabase_vault` (nativo Supabase) |

## Arquitetura

```
┌─────────────────────────────────────────────┐
│  Frontend (Vite + React + shadcn)           │
│  Vercel · single-user · lê do Supabase      │
└──────────────────┬──────────────────────────┘
                   │ supabase-js (query tables)
                   ▼
┌─────────────────────────────────────────────┐
│  Supabase do hub (projeto próprio)          │
│  - Postgres: accounts/orgs/projects/        │
│    snapshots/history                        │
│  - Edge Functions: sync-account, sync-all,  │
│    add-account, delete-account              │
│  - pg_cron: dispara sync diário             │
│  - supabase_vault: criptografia dos PATs    │
└──────────────────┬──────────────────────────┘
                   │ HTTPS (Bearer PAT)
                   ▼
┌─────────────────────────────────────────────┐
│  Supabase Management API                    │
│  /v1/organizations · /v1/projects           │
│  /v1/projects/{ref}/usage · database · auth │
│  /v1/organizations/{id}/billing/invoices    │
└─────────────────────────────────────────────┘
```

**Componentes principais:**

- **Frontend** lê direto das tabelas do Supabase do hub — zero chamadas à Management API em tempo real
- **Edge Functions** encapsulam toda chamada à Management API e toda descriptografia de PAT
- **pg_cron** dispara `sync-all` 1x/dia (06:00 UTC = 03:00 BRT)
- **Botão "Sincronizar agora"** chama `sync-account` da conta clicada

## Data model (Postgres)

```sql
-- Conta Supabase (raiz, 1 PAT por linha)
create table supabase_accounts (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  pat_secret_id     uuid not null,              -- ref ao supabase_vault
  created_at        timestamptz not null default now(),
  last_synced_at    timestamptz,
  last_sync_status  text check (last_sync_status in ('ok','error','running')),
  last_sync_error   text
);

-- Organizações (descobertas via PAT)
create table organizations (
  id                uuid primary key default gen_random_uuid(),
  account_id        uuid not null references supabase_accounts(id) on delete cascade,
  supabase_org_id   text not null,
  name              text not null,
  plan              text,                       -- free | pro | team | enterprise
  unique (account_id, supabase_org_id)
);

-- Projetos
create table projects (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references organizations(id) on delete cascade,
  ref                 text not null unique,     -- project ref Supabase
  name                text not null,
  region              text,
  status              text,                     -- ACTIVE_HEALTHY | INACTIVE | ...
  created_at_supabase timestamptz
);

-- Snapshot atual (sobrescreve por sync)
create table project_snapshots (
  project_id            uuid primary key references projects(id) on delete cascade,
  db_size_bytes         bigint,
  db_tables_count       int,
  auth_users            int,
  storage_bytes         bigint,
  edge_invocations_30d  bigint,
  monthly_cost_usd      numeric(10,2),
  compute_size          text,
  is_paused             bool default false,
  raw_usage             jsonb,                  -- resposta bruta
  synced_at             timestamptz not null default now()
);

-- Histórico leve (1 linha/métrica/projeto/dia)
create table metric_history (
  id            bigserial primary key,
  project_id    uuid not null references projects(id) on delete cascade,
  metric        text not null,                  -- db_size | auth_users | cost_usd | storage
  value         numeric not null,
  captured_at   date not null,
  unique (project_id, metric, captured_at)
);

-- Billing por organização
create table org_invoices (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  period_start    date not null,
  period_end      date not null,
  total_usd       numeric(10,2),
  status          text,                         -- paid | open | void
  raw             jsonb,
  unique (organization_id, period_start, period_end)
);
```

**RLS:** todas as tabelas com policy `authenticated only`. Edge Functions usam `service_role` para ignorar RLS durante sync.

## Rotas & UI

```
/                   Overview — cards agregados + tabela unificada de projetos
/accounts           Lista de contas + botão "Adicionar"
/accounts/:id       Detalhe da conta (orgs + projetos dentro)
/organizations/:id  Detalhe da org (billing + projetos)
/projects/:ref      Detalhe do projeto (tabs: visão / crescimento / uso)
/settings           Gerenciamento de PATs, cron, tema
```

**Páginas:**

- **Overview** — `MetricCard`s no topo: Contas, Orgs, Projetos ativos, Projetos pausados, Custo total mensal, DB size total, Auth users total. Tabela unificada filtrável (conta, org, status, região).
- **Conta** — info, status do último sync em destaque, lista de orgs como cards.
- **Organização** — gráfico de custo mensal (12 meses), fatura corrente, lista de projetos.
- **Projeto** — tabs: **Visão geral** (snapshot) · **Crescimento** (gráficos Recharts de db_size/auth_users/cost) · **Uso** (JSON viewer do `raw_usage`).
- **Settings** — adicionar / rotacionar / remover PAT, hora do cron, tema.

**Componentes (reuso do stripe-hub quando possível):** `AccountCard`, `MetricCard`, `ProjectsTable`, `AddAccountModal`, `GrowthChart`, `StatusBadge`, `SyncButton`, `JsonViewer`.

## Edge Functions

| Função | Gatilho | Responsabilidade |
|---|---|---|
| `add-account` | UI (`AddAccountModal`) | Valida PAT via `GET /v1/organizations`; guarda no `vault`; cria `supabase_accounts`; enfileira primeiro `sync-account` |
| `delete-account` | UI | Remove `supabase_accounts` (cascade); remove secret do vault |
| `sync-account` | cron + botão "Sincronizar" | Sync completo de uma conta |
| `sync-all` | pg_cron diário | Itera todas as contas, chama `sync-account` em paralelo (concorrência 3) |

### Fluxo `sync-account`

```
1. Descriptografa PAT via vault
2. UPDATE supabase_accounts SET last_sync_status = 'running'
3. GET /v1/organizations                       → UPSERT organizations
4. Para cada org:
     GET /v1/projects                          → UPSERT projects (filtrado por org)
5. Para cada projeto ativo em paralelo (limite 5):
     GET /v1/projects/{ref}/usage              → snapshot
     GET /v1/projects/{ref}/database           → db_size, tables
     GET /v1/projects/{ref}/auth/config        → auth users
     UPSERT project_snapshots                  (PK = project_id, sobrescreve)
     INSERT metric_history                     (ON CONFLICT (project_id, metric, captured_at) DO NOTHING)
6. Para cada org:
     GET /v1/organizations/{id}/billing/invoices → UPSERT org_invoices
7. UPDATE supabase_accounts SET last_sync_status='ok', last_synced_at=now()
```

Erros capturados atualizam `last_sync_status='error'` e `last_sync_error`.

### Cron

```sql
select cron.schedule(
  'supabase-hub-sync-all',
  '0 6 * * *',  -- 06:00 UTC = 03:00 BRT
  $$ select net.http_post(
       url := current_setting('app.sync_all_url'),
       headers := jsonb_build_object('Authorization', 'Bearer ' || current_setting('app.service_role_key'))
     ) $$
);
```

## Tratamento de erros

- **PAT inválido/revogado (401/403):** grava erro na conta, badge vermelho na UI, botão "Atualizar PAT"
- **Rate limit Management API (60 rpm):** respeita `Retry-After`; processa projetos em lotes de 5
- **Projeto pausado/deletado:** atualiza `status`, snapshot mantém últimos valores, history preservado
- **Sync parcial:** idempotente (UPSERTs), retry refaz o trabalho sem duplicar
- **Timeout de Edge Function:** `sync-all` delega `sync-account` via `net.http_post` async — cada conta tem seu próprio timeout

## Testes

- **Vitest:** utils (parsers de resposta da Management API, encrypt/decrypt helpers)
- **Teste manual browser:** cadastro de conta, visualização, sync manual, falha de PAT
- **Testes da Edge Function:** Deno test para `sync-account` contra mock da Management API

## Riscos & mitigações

| Risco | Mitigação |
|---|---|
| Vazamento de PAT | Vault nativo + nunca expor no frontend; só service_role descriptografa |
| Mudança no schema da Management API | `raw_usage`/`raw` jsonb preserva resposta bruta; parser isolado em função |
| Crescimento descontrolado de `metric_history` | 1 linha/dia/métrica/projeto → negligível (~1MB/ano para 50 projetos) |
| Falha do cron silenciosa | UI mostra `last_synced_at` por conta; badge se >48h |
| Dependência de única rota (`/usage`) | `raw_usage jsonb` preserva tudo para evolução futura |

## Roadmap futuro (fora do V1)

- Alertas (Discord/email) quando projeto pausado ou custo subir >X%
- Exportação CSV/Sheets
- Suporte a service role keys por projeto para queries customizadas
- Multi-user via Supabase Auth + id.marfin.co

## Apêndice — Referência rápida de endpoints

- `GET /v1/organizations` — lista orgs
- `GET /v1/projects` — lista todos os projetos (filtra por org via `organization_id`)
- `GET /v1/projects/{ref}/usage` — usage métricas
- `GET /v1/projects/{ref}/database` — db size, tables
- `GET /v1/projects/{ref}/auth/config` — auth config
- `GET /v1/organizations/{id}/billing/invoices` — faturas

Base URL: `https://api.supabase.com`
Header: `Authorization: Bearer <PAT>`
