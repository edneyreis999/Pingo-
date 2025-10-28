📱 PoC — App de Controle de Finanças (Edney + Esposa)

1. Objetivo do PoC

Criar um aplicativo mobile para que Edney e sua esposa controlem finanças pessoais e compartilhadas.

Prova de valor em até 2–4 semanas
 • Alertas no WhatsApp sobre contas a vencer e possibilidade de marcar como pagas.
 • Registro de gastos avulsos e geração de resumos por categoria.

Premissas de sucesso
 • 90% das contas registradas antes do vencimento.
 • Reduzir o tempo de localizar um boleto a < 1 min (link ou info no app).

Escopo de usuários
 • Edney + esposa (2 usuários).
 • Suporte a famílias (grupos de contas compartilhadas).
 • Um usuário pode participar de múltiplas famílias ao mesmo tempo (ex.: Família Casa, Família Pais).

Moeda e localização: BRL, fuso America/Sao_Paulo, datas dd/mm/aaaa.

⸻

2. Modelo de Accounts e Família
 • Cada usuário possui sua própria account.
 • Cada conta/Despesa pertence a 1..N accounts.
 • Para que alguém veja uma conta existente, é necessário o criador adicioná-la manualmente na account.
 • Remoção de membros da família não será coberta no PoC.
 • Categorias podem ser globais da família ou privadas (à escolha do usuário).

⸻

3. Contas (dados e regras)

Tipos
 • Recorrentes (ex.: aluguel, energia).
 • Avulsas (ex.: compra pontual).

Recorrência
 • Suporte simplificado: mensal, semanal ou anual.
 • Datas exatas (29/30/31) são respeitadas, mesmo em meses menores.

Campos obrigatórios
 • título
 • categoria (obrigatória; default = “Outros”)
 • valor previsto
 • vencimento
 • recorrência (se houver)
 • status (pendente/pago/atrasado)
 • “onde pagar” (PIX/URL/email/anexo)
 • participantes (accounts)
 • notas
 • lembretes configuráveis (PoC = lembrete fixo de 3 dias antes + repetição diária até pagar ou silenciar).

Regras de pagamento
 • Global: status pago vale para todos os participantes.
 • Sem suporte a pagamento parcial ou estornos.
 • Próxima instância de conta recorrente é gerada automaticamente quando paga.
 • Guardar no schema quem pagou (mesmo que o PoC não use isso ainda).
 • Data de vencimento é sempre mostrada como data real, mesmo em feriados/fins de semana (mensagem de aviso pode ser ajustada).

⸻

4. Gastos Avulsos
 • Devem ter categoria associada (default = “Outros”).
 • Podem ser vinculados a uma ou mais accounts.
 • São exibidos nos mesmos relatórios que as contas fixas.

⸻

5. Integração com WhatsApp

Estrutura
 • DM individual: cada usuário conversa com o bot.
 • Grupo família: criado quando alguém convida outro usuário.

Ações no WhatsApp (PoC)
 • Alertas de contas: 3 dias antes, diariamente até pagar ou silenciar.
 • Comando: marcar conta como paga.
 • Pergunta diária: “Gastou algo hoje?”.

Regras
 • Todos os participantes do grupo recebem notificações.
 • Marcação de conta como paga no app → notificação enviada para o WhatsApp.
 • Se responder “não” na pergunta diária, encerra o ciclo do dia.
 • Se não responder, o bot insiste diariamente.
 • Histórico de interações do WhatsApp não será salvo no PoC.
 • Sem autenticação extra (somente números pré-configurados).

⸻

6. Categorias
 • Iniciais: moradia, utilidades, mercado, lazer, saúde, transporte, assinaturas, educação, impostos, outros.
 • Pré-cadastradas no app.
 • Usuários podem editar/excluir categorias padrão.
 • Podem ser globais da família ou privadas.

⸻

7. Relatórios
 • Total combinado das contas conjuntas.
 • Breakdown de quanto cada um contribuiu (quem pagou mais).
 • Filtros por período customizável (não só mês).
 • Mostrar apenas valores efetivamente pagos.

⸻

8. Experiência de Uso
 • Sem onboarding inicial no PoC.
 • Sem suporte offline/cache.
 • Diferenciação visual de contas: cor + ícone + etiqueta.

⸻

9. Futuro e Expansão (preparação do schema)
 • Guardar responsável pelo pagamento.
 • Campo para meio de pagamento (PIX, cartão, débito automático), mesmo que no PoC seja só string.
 • Campo “origem” (manual/email/site) não incluído no PoC.
 • Multi-moeda não é prioridade.

⸻

10. Casos de Exceção
 • Contas em feriados/finais de semana → mostrar data real, ajustar só a mensagem.
 • Contas em 29/30/31 → mostrar data real.
 • Se ninguém responder o bot por vários dias, ele continua insistindo.
 • Marcação duplicada de pagamento → segunda ação é ignorada.

⸻

11. Arquitetura e Engenharia

Stack
 • Mobile: React Native (Expo).
 • API/BFF: GraphQL (Apollo).
 • Backend: NestJS.
 • Mensageria: MessageBus com adapters → Kafka (dev) e Pub/Sub (prod).
 • DB: Postgres + Prisma.
 • WhatsApp: provider oficial (Cloud API/Meta).
 • Infra: Docker Compose (dev), GCP (Cloud Run + Cloud SQL + Pub/Sub) (prod).

GraphQL Schema (MVP)
 • Entities: AccountUser, Bill, Category, Payment, Reminder.
 • Queries: bills(filter), calendar(month), reports(summary).
 • Mutations: createBill, updateBill, markPaid, createCategory, linkParticipants, setupReminder.
 • Sem upload de arquivos no PoC.

Eventos
 • Emitidos: BillCreated, BillDueSoon, BillPaid.
 • Porta de mensageria isolada (KafkaAdapter, PubSubAdapter).

Observabilidade
 • Log estruturado.
 • Métricas mínimas: contas criadas, lembretes enviados/entregues, taxa de cliques em “marcar pago”.

Segurança
 • Apenas números de WhatsApp autorizados.

⸻

🎯 Corte final do MVP
 1. CRUD de contas (recorrente/avulsa), categorias, participantes (2 accounts).
 2. Lista de contas com filtros básicos (pendentes/pagas/atrasadas, por categoria/account).
 3. Lembretes WhatsApp (3 dias antes e diariamente) + marcar pago.
 4. Relatórios simples: total previsto vs pago vs pendente; breakdown por categoria e por account.
 5. Eventos BillCreated, BillDueSoon, BillPaid.
 6. Observabilidade mínima.
 7. Diferenciação visual de contas (cor/ícone/etiqueta).

⸻
