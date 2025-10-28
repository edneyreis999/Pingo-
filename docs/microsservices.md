# App de Finanças (PoC) — Arquitetura Monolítica (NestJS)

Este documento simplifica a arquitetura para um único servidor NestJS com módulos internos. A comunicação entre módulos usa EventEmitter2 (via `@nestjs/event-emitter`), abstraída por uma interface de mensageria para futura troca por Kafka/PubSub. Alinhado a `docs/sobre-o-negocio.md` e ao foco do MVP em 2–4 semanas.

## Personas e Canais

- Usuários: Edney e esposa (2 usuários iniciais).
- Famílias: grupos de contas compartilhadas; um usuário pode estar em múltiplas famílias.
- Bot WhatsApp: lembretes e comandos (marcar pago, pergunta diária).
- App Mobile: React Native (Expo) consumindo GraphQL.

## Módulos NestJS (no mesmo servidor)

- GraphQLModule
  - Apollo GraphQL como única porta pública do backend.

- AccountsModule
  - AccountUser, Família, vínculo de participantes com contas/gastos.

- BillingModule
  - Bill (recorrente/avulsa), Category, Payment, regras de status e geração da próxima instância.

- NotifierModule (WhatsApp)
  - Integração com WhatsApp Cloud API: envio de alertas, confirmação de pagamento, pergunta diária; recepção de webhooks.

- SchedulerModule
  - Cron/intervalos: varreduras diárias e emissão de eventos BillDueSoon (3 dias antes e diariamente até pagar/silenciar).

- MessagingModule
  - Define a interface `MessageBus` e a implementação padrão `InMemoryBus` usando EventEmitter2.
  - Posteriormente, pode receber `KafkaAdapter` mantendo a mesma interface.

- PrismaModule / Persistence
  - Postgres + Prisma; um único banco para todo o PoC.

## Modelo de Dados (alto nível)

- AccountUser: `id`, `nome`, `telefone`, `whatsapp_opt_in`.
- Família: `id`, `nome`, membros (`AccountUser`).
- Category: iniciais pré-cadastradas; escopo família ou privado; `id`, `nome`, `escopo`, `cor`, `ícone`.
- Bill: `id`, `título`, `categoria`, `valor_previsto`, `vencimento`, `recorrência` (mensal/semanal/anual|nula), `status` (pendente/pago/atrasado), `onde_pagar`, `participantes`, `notas`.
- Payment: `id`, `bill_id`, `pago_por`, `data_pagamento`, `valor_pago` (sem parcial no PoC), `meio_pagamento`.
- Reminder: lembrete fixo (3 dias antes + repetição diária).

Regras
- “Pago” é global para todos os participantes.
- Ao marcar pago, gera a próxima instância quando recorrente.
- Respeitar 29/30/31 e mostrar data real em feriados/fins de semana.

## GraphQL (MVP)

- Entities: `AccountUser`, `Bill`, `Category`, `Payment`, `Reminder`.
- Queries: `bills(filter)`, `calendar(month)`, `reports(summary)`.
- Mutations: `createBill`, `updateBill`, `markPaid`, `createCategory`, `linkParticipants`, `setupReminder`.
- Sem upload de arquivos no PoC.

## Eventos de Domínio (in-memory via EventEmitter2)

- `BillCreated`: emitido por BillingModule (após criação).
- `BillDueSoon`: emitido por SchedulerModule (3 dias antes e diariamente).
- `BillPaid`: emitido por BillingModule (ao `markPaid`).

Consumidores
- NotifierModule escuta `BillDueSoon` e `BillPaid` para enviar WhatsApp.
- SchedulerModule escuta `BillPaid` para cancelar lembretes futuros.

Abstração da mensageria
- Interface `MessageBus` com métodos `publish(event)` e `subscribe(eventName, handler)`.
- Implementação padrão: `InMemoryBus` usando `@nestjs/event-emitter` (EventEmitter2).
- Futuro: `KafkaAdapter` plugável sem mudar os módulos de domínio.

## Fluxos Principais

- Lembretes: SchedulerModule publica `BillDueSoon` → NotifierModule envia WhatsApp aos participantes.
- Marcar pago (app): App → GraphQL → BillingModule `markPaid` → emite `BillPaid` → NotifierModule confirma no WhatsApp.
- Marcar pago (WhatsApp): Webhook no NotifierModule interpreta comando → chama BillingModule → emite `BillPaid` → confirma.
- Pergunta diária: NotifierModule dispara → se “sim”, direciona para criação de gasto avulso (deep link) → GraphQL `createBill`.

## Integrações externas e relações

- `app_mobile` → backend NestJS: HTTPS/GraphQL.
- Backend → `whatsapp_cloud_api`: HTTPS (envio/recebimento via webhook).
- Backend → `postgres`: Postgres via Prisma.
- Comunicação interna entre módulos: síncrona (services) e assíncrona (EventEmitter2).

## Observabilidade e Segurança

- Log estruturado; métricas mínimas: contas criadas, lembretes enviados/entregues, taxa de “marcar pago”.
- WhatsApp: apenas números autorizados (whitelist) no PoC.
- Tráfego externo via HTTPS.

## Deploy e Ambientes

- Dev: Docker Compose com `backend` (único serviço NestJS) e `postgres`.
- Prod: Cloud Run (um serviço), Cloud SQL (Postgres), Cloud Scheduler (gatilhos diários), WhatsApp Cloud API.
- Sem Kafka no PoC; a interface de mensageria já prevê troca futura.

## Corte do MVP (referência)

1) CRUD de contas (recorrente/avulsa), categorias, participantes (2 accounts).
2) Lista de contas com filtros básicos (pendentes/pagas/atrasadas, por categoria/account).
3) Lembretes WhatsApp (3 dias antes e diariamente) + marcar pago.
4) Relatórios simples: total previsto vs pago vs pendente; breakdown por categoria e por account.
5) Eventos `BillCreated`, `BillDueSoon`, `BillPaid` em memória.
6) Observabilidade mínima.
7) Diferenciação visual de contas (cor/ícone/etiqueta) no app.
