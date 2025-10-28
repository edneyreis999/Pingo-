🔍 Exploração Detalhada por Camada

  A. Autenticação & Onboarding

  Fluxo de Cadastro:

- Autenticação via telefone (OTP por SMS/WhatsApp) ou e-mail/senha tradicional?
  - e-mail/senha tradicional
- Vinculação obrigatória do WhatsApp no cadastro ou opcional?
  - opcional
- Como funciona a verificação: o app envia código via WhatsApp Business API no próprio número do usuário?
  - Sim, envia o código via WhatsApp Business API no proprio numero do usuario

  Gestão de Famílias:

- Quem pode criar uma família? Qualquer usuário?
  - Qualquer usuário. troque familia por grupos e o usuario pode dar um nome ao grupo.
- Limite de famílias por usuário (ex: máximo 5)?
  - 5
- Como funciona o convite: link de convite, código PIN, aprovação manual do admin?
  - Link de convite

  Cenário Crítico:
  João cria "Família Silva" → convida Maria por link →
  Maria clica no link → o que acontece?
  a) Ela já tem conta? → Adiciona automaticamente
    Sim
  b) Ela não tem conta? → Fluxo de cadastro + aceite automático
    Sim
  c) Convite expira? Quanto tempo?
    3 dias

  ---
  B. Modelo de Dados & Entidades

  Entidades Principais (Prisma Schema):

⏺ // Proposta de Schema - Validar com o cliente

  model User {
    id            String   @id @default(uuid())
    phone         String   @unique
    email         String?  @unique
    name          String
    whatsappOptIn Boolean  @default(false)
    createdAt     DateTime @default(now())

    familyMemberships FamilyMember[]
    payments          Payment[]
  }

  model Family {
    id        String   @id @default(uuid())
    name      String
    createdAt DateTime @default(now())

    members  FamilyMember[]
    expenses Expense[]
  }

  model FamilyMember {
    id       String @id @default(uuid())
    role     Role   @default(MEMBER) // ADMIN, MEMBER, VIEWER

    user     User   @relation(fields: [userId], references: [id])
    userId   String
    family   Family @relation(fields: [familyId], references: [id])
    familyId String

    @@unique([userId, familyId])
  }

  model Expense {
    id          String   @id @default(uuid())
    description String
    amount      Decimal  @db.Money
    dueDate     DateTime
    status      ExpenseStatus @default(PENDING) // PENDING, PAID, OVERDUE

    // Recorrência
    isRecurring       Boolean @default(false)
    recurrencePattern String? // "MONTHLY", "YEARLY", "CUSTOM:15"

    category   Category @relation(fields: [categoryId], references: [id])
    categoryId String

    family     Family   @relation(fields: [familyId], references: [id])
    familyId   String

    paymentLink String? // Link PIX ou boleto

    payments     Payment[]
    notifications Notification[]
    metaData String?
  }

  model Payment {
    id           String   @id @default(uuid())
    amount       Decimal  @db.Money
    paidAt       DateTime @default(now())
    confirmedVia String   // "whatsapp", "app"

    expense   Expense @relation(fields: [expenseId], references: [id])
    expenseId String

    paidBy   User   @relation(fields: [paidById], references: [id])
    paidById String
  }

  model Category {
    id       String    @id @default(uuid())
    name     String
    icon     String?
    expenses Expense[]
  }

  model Notification {
    id         String   @id @default(uuid())
    sentAt     DateTime @default(now())
    type       String   // "DUE_REMINDER", "OVERDUE_ALERT"
    whatsappId String?  // ID da mensagem no WhatsApp

    expense   Expense @relation(fields: [expenseId], references: [id])
    expenseId String
  }

  Questões sobre o Schema:

  1. Anexos: Usuários podem anexar foto do boleto/nota fiscal à despesa?
     1. Por hora, não
  2. Auditoria: Precisa rastrear quem criou/editou cada despesa (campo createdBy)?
     1. Sim.
  3. Soft Delete: Despesas/famílias deletadas vão para "lixeira" ou são removidas permanentemente?
     1. Vão para "lixeira"
  4. Comentários: Membros da família podem comentar em uma despesa (tipo chat)?
     1. Não

  ---
  C. Integração WhatsApp Business API

  Configuração Necessária:

- Conta Meta Business verificada
- Número de telefone dedicado (não pode ser usado em app pessoal)
- Webhook configurado para receber respostas dos usuários
- Templates de mensagem pré-aprovados pelo Meta

  Fluxo de Notificação (Detalhado):

  sequenceDiagram
      participant Cron as Cron Job (NestJS)
      participant DB as PostgreSQL
      participant WAPI as WhatsApp API
      participant User as Usuário
      participant Webhook as Webhook Handler

      Cron->>DB: Busca despesas vencendo em X dias
      DB-->>Cron: Lista de despesas
      Cron->>WAPI: Envia template de notificação
      WAPI->>User: "💳 Conta de luz vence em 3 dias..."
      User->>WAPI: Responde "PAGO" ou clica botão
      WAPI->>Webhook: POST /webhooks/whatsapp
      Webhook->>DB: Atualiza expense.status = PAID
      Webhook->>User: "✅ Pagamento confirmado!"

  Perguntas Críticas:

  1. Timing de Notificações: Quantos dias antes do vencimento enviar? (ex: 3 dias, 1 dia, no dia?)
     1. 3 dias por default, mas precisa ter uma tela de configuracao de notificação.
  2. Renotificação: Se vencida e não paga, reenvia alerta? Frequência?
     1. Um dia depois e 3 dias depois do vencimento. configurar na tela de configuracao
  3. Múltiplos Membros: Notificação vai para todos os membros da família ou só quem criou a despesa?
     1. Vai para todos do grupo
  4. Confirmação via Botão vs Texto: Prefere botões interativos (mais UX) ou resposta de texto (mais simples)?
     1. Resposta de texto

  Template de Mensagem (precisa aprovação Meta):
  💳 *{{expense_description}}*
  Vencimento: {{due_date}}
  Valor: R$ {{amount}}

  Para confirmar o pagamento:

- Responda *PAGO*
- Ou clique no link: {{payment_link}}

  Família: {{family_name}}

  ---
  D. Funcionalidades & Priorização MVP

  Features Core (MVP Essencial):

- Cadastro/Login com telefone
- Criar/gerenciar famílias
- Adicionar despesas (pontual + recorrente)
- Categorização de despesas
- Notificações WhatsApp (vencimento)
- Confirmação de pagamento via WhatsApp
- Dashboard com totais (previsto/pago/pendente)
- Listagem de despesas por categoria

  Features Secundárias (Pós-MVP):

- Relatórios gráficos (gráfico de pizza, linhas)
- Exportação de relatórios (PDF/Excel)
- Upload de comprovantes/notas fiscais
- Geração automática de QR Code PIX
- Divisão de pagamento entre membros
- Notificações push in-app (além do WhatsApp)
- OCR para extrair valor de boletos fotografados

  Questão de Priorização:
  Qual dessas features secundárias você considera mais crítica para incluir no MVP?
  R: Relatórios gráficos (gráfico de pizza, linhas)

  ---
  E. Infraestrutura & Deployment

  Questões Operacionais:

  1. Hospedagem: Cloud provider preferido? (AWS, GCP, Azure, Heroku?)
     1. GCP
  2. Escalabilidade: Quantos usuários/famílias esperados nos primeiros 6 meses?
     1. 10
  3. Backup: Frequência de backup do banco (diário, semanal)?
     1. Semanal
  4. Monitoramento: Ferramenta de logs/erros (Sentry, Datadog, New Relic)?
     1. Sem monitoramento por enquanto
  5. CI/CD: Pipeline automatizado (GitHub Actions, GitLab CI)?
     1. GitHub Actions

  Custos Estimados (WhatsApp Business API):

- Conversas Iniciadas pelo Negócio: ~R$ 0,30 por conversa (notificações)
- Conversas Iniciadas pelo Usuário: Primeiras 1000/mês gratuitas
- Implicação: Se 100 famílias × 10 notificações/mês = 1000 notificações × R$ 0,30 = R$ 300/mês

  Como pretende cobrir esse custo? Modelo freemium ou assinatura desde o início?
  R: freemium

  ---
  F. UX & Fluxos Críticos

  Fluxo: Criação de Despesa Recorrente

  1. User clica "+ Nova Despesa"
  2. Preenche: Descrição, Valor, Categoria, Vencimento
  3. Toggle "Repetir mensalmente" → ativa
     1. Aqui ao invés de um togle, um dropdown para escolher a recorrencia. Mensal, Semanal, Anual, Quinzenal Custom. E por padrão vem OneTime Bill.
  4. Sistema pergunta: "Até quando repetir?" (Indeterminado / Até data X / X vezes)
  5. Salva → Sistema cria instâncias futuras ou gera sob demanda?

  Questão: O sistema cria todas as instâncias futuras da despesa recorrente antecipadamente (ex: 12 meses) ou gera "just-in-time" no mês correspondente?
  R: Cria despesa recorrente antecipadamente

  Fluxo: Confirmação de Pagamento via WhatsApp
  User recebe: "💳 Netflix - Vence 15/06 - R$ 45,90"
  User responde: "pago"
  Sistema:
    1. Identifica o usuário pelo número do WhatsApp
    2. Localiza a despesa mencionada
    3. Atualiza status → PAID
    4. Registra Payment (paidBy = user, confirmedVia = whatsapp)
    5. Responde: "✅ Pagamento confirmado! Obrigado, João."

  Questão de Ambiguidade: Se o usuário tem 3 contas vencendo e responde apenas "pago", como o sistema identifica qual conta ele pagou? Opções:

- A) Notificação inclui código único (ex: "Responda PAGO-1234")
- B) Sistema assume a próxima a vencer
- C) Bot pergunta qual conta ("Você tem 3 contas pendentes, qual você pagou?")

Bot pergunta qual conta o usuario pagou

  ---
  🎯 Decisões Pendentes para Especificação Final

  Críticas (bloqueiam implementação):

  1. Autenticação: OTP via WhatsApp ou SMS tradicional?
     1. SMS tradicional
  2. Notificações: Para todos os membros ou apenas criador da despesa?
     1. Todos os membros
  3. Recorrências: Instâncias pré-criadas ou geradas sob demanda?
     1. pré-criadas
  4. Ambiguidade de Pagamento: Como resolver quando múltiplas contas estão pendentes?
     1. Tratar cada uma individualmente. Cada uma gera sua notificação e seu fluxo.

  Importantes (impactam escopo MVP):
  5. Anexos de comprovantes no MVP ou pós-MVP? pós-MVP
  6. Geração de QR Code PIX automática ou apenas campo de texto? pós-MVP
  7. Hospedagem: cloud provider escolhido? pós-MVP
  8. Modelo de monetização: freemium, assinatura, ou gratuito inicialmente? gratuito inicialmente
