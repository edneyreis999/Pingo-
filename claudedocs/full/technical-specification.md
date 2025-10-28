# Especificação Técnica: Pingos

## Aplicativo de Gestão Financeira Compartilhada

**Versão**: 1.0
**Data**: 2025-10-28
**Status**: Especificação Aprovada

---

## 📋 Sumário Executivo

### Visão Geral

Pingos é um aplicativo mobile para gerenciamento de finanças pessoais e compartilhadas, com foco em controle de contas recorrentes e pontuais através de grupos colaborativos. A solução integra-se ao WhatsApp Business API para notificações automáticas e confirmação de pagamento via mensagem.

### Objetivos do Produto

- Centralizar controle de despesas em grupos familiares/compartilhados
- Reduzir inadimplência através de notificações proativas via WhatsApp
- Fornecer visibilidade financeira com relatórios consolidados
- Simplificar confirmação de pagamentos através de interface conversacional

### Stack Tecnológico

```yaml
Frontend:
  - React Native (iOS + Android)
  - Expo (opcional, validar necessidade)

Backend:
  - NestJS (Node.js framework)
  - Prisma ORM
  - PostgreSQL

Integrações:
  - WhatsApp Business API (oficial)
  - SMS Gateway (OTP autenticação)

Infraestrutura:
  - Google Cloud Platform (GCP)
  - Cloud SQL (PostgreSQL)
  - Cloud Run / GKE (containers)
  - Cloud Storage (futuros anexos)

DevOps:
  - GitHub Actions (CI/CD)
  - Docker (containerização)
  - Backup semanal automatizado
```

---

## 🏗️ Arquitetura de Sistema

### Diagrama de Alto Nível

```
┌─────────────────────────────────────────────────────────────────┐
│                        CAMADA CLIENTE                           │
│  ┌──────────────┐                        ┌──────────────┐       │
│  │   iOS App    │                        │ Android App  │       │
│  │ React Native │                        │React Native  │       │
│  └──────┬───────┘                        └──────┬───────┘       │
│         │                                       │               │
│         └───────────────────┬───────────────────┘               │
└─────────────────────────────┼─────────────────────────────────┘
                              │
                    ┌─────────▼──────────┐
                    │   API Gateway      │
                    │   (Load Balancer)  │
                    └─────────┬──────────┘
                              │
┌─────────────────────────────┼─────────────────────────────────┐
│                     CAMADA BACKEND                             │
│         ┌────────────────────┼─────────────────┐               │
│         │                    │                 │               │
│  ┌──────▼──────┐     ┌──────▼──────┐   ┌─────▼──────┐        │
│  │   Auth      │     │   Core      │   │  Webhook   │        │
│  │   Module    │     │   API       │   │  Handler   │        │
│  │  (NestJS)   │     │  (NestJS)   │   │ (WhatsApp) │        │
│  └──────┬──────┘     └──────┬──────┘   └─────┬──────┘        │
│         │                    │                 │               │
│         └────────────────────┼─────────────────┘               │
│                              │                                 │
│                      ┌───────▼────────┐                        │
│                      │  Prisma ORM    │                        │
│                      └───────┬────────┘                        │
└──────────────────────────────┼──────────────────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │   PostgreSQL        │
                    │   (Cloud SQL)       │
                    └─────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    SERVIÇOS EXTERNOS                            │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐       │
│  │  WhatsApp    │   │  SMS Gateway │   │   Cron Jobs  │       │
│  │  Business    │   │   (OTP)      │   │  (Scheduler) │       │
│  │     API      │   │              │   │              │       │
│  └──────────────┘   └──────────────┘   └──────────────┘       │
└─────────────────────────────────────────────────────────────────┘
```

### Módulos do Backend (NestJS)

```typescript
src/
├── modules/
│   ├── auth/                    # Autenticação e autorização
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── strategies/
│   │   │   ├── jwt.strategy.ts
│   │   │   └── local.strategy.ts
│   │   └── dto/
│   │       ├── login.dto.ts
│   │       └── register.dto.ts
│   │
│   ├── users/                   # Gestão de usuários
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   └── dto/
│   │
│   ├── groups/                  # Gestão de grupos
│   │   ├── groups.controller.ts
│   │   ├── groups.service.ts
│   │   ├── invites.service.ts
│   │   └── dto/
│   │
│   ├── expenses/                # Despesas e pagamentos
│   │   ├── expenses.controller.ts
│   │   ├── expenses.service.ts
│   │   ├── payments.service.ts
│   │   ├── recurrence.service.ts
│   │   └── dto/
│   │
│   ├── categories/              # Categorias de despesas
│   │   ├── categories.controller.ts
│   │   ├── categories.service.ts
│   │   └── dto/
│   │
│   ├── notifications/           # Sistema de notificações
│   │   ├── notifications.service.ts
│   │   ├── notification-scheduler.service.ts
│   │   └── dto/
│   │
│   ├── whatsapp/               # Integração WhatsApp
│   │   ├── whatsapp.controller.ts (webhook)
│   │   ├── whatsapp.service.ts
│   │   ├── message-parser.service.ts
│   │   └── dto/
│   │
│   ├── reports/                # Relatórios e analytics
│   │   ├── reports.controller.ts
│   │   ├── reports.service.ts
│   │   └── dto/
│   │
│   └── settings/               # Configurações de notificação
│       ├── settings.controller.ts
│       ├── settings.service.ts
│       └── dto/
│
├── common/
│   ├── decorators/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   └── pipes/
│
├── database/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   └── prisma.service.ts
│
└── config/
    ├── app.config.ts
    ├── database.config.ts
    └── whatsapp.config.ts
```

---

## 💾 Modelo de Dados

### Schema Prisma Completo

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================================
// AUTENTICAÇÃO & USUÁRIOS
// ============================================================================

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  password      String    // Hash bcrypt
  name          String
  phone         String    @unique
  whatsappOptIn Boolean   @default(false)

  // Auditoria
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime? // Soft delete

  // Relações
  groupMemberships GroupMember[]
  payments         Payment[]
  createdExpenses  Expense[]     @relation("ExpenseCreator")
  invitesSent      Invite[]      @relation("InviteSender")
  settings         NotificationSettings?

  @@index([email])
  @@index([phone])
  @@map("users")
}

// ============================================================================
// GRUPOS (ex-Famílias)
// ============================================================================

model Group {
  id        String    @id @default(uuid())
  name      String

  // Auditoria
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime? // Soft delete

  // Relações
  members   GroupMember[]
  expenses  Expense[]
  invites   Invite[]

  @@map("groups")
}

enum GroupRole {
  ADMIN
  MEMBER
  VIEWER
}

model GroupMember {
  id       String    @id @default(uuid())
  role     GroupRole @default(MEMBER)

  // Auditoria
  joinedAt DateTime  @default(now())

  // Relações
  user     User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId   String
  group    Group     @relation(fields: [groupId], references: [id], onDelete: Cascade)
  groupId  String

  @@unique([userId, groupId])
  @@index([userId])
  @@index([groupId])
  @@map("group_members")
}

model Invite {
  id          String    @id @default(uuid())
  token       String    @unique @default(uuid())
  expiresAt   DateTime  // 3 dias a partir da criação
  acceptedAt  DateTime?

  // Relações
  group       Group     @relation(fields: [groupId], references: [id], onDelete: Cascade)
  groupId     String
  sender      User      @relation("InviteSender", fields: [senderId], references: [id])
  senderId    String

  // Auditoria
  createdAt   DateTime  @default(now())

  @@index([token])
  @@index([groupId])
  @@map("invites")
}

// ============================================================================
// CATEGORIAS
// ============================================================================

model Category {
  id       String    @id @default(uuid())
  name     String
  icon     String?   // Nome do ícone (ex: "food", "transport")
  color    String?   // Hex color

  // Sistema vs Personalizada
  isSystem Boolean   @default(false)

  // Relações
  expenses Expense[]

  @@map("categories")
}

// ============================================================================
// DESPESAS E PAGAMENTOS
// ============================================================================

enum ExpenseStatus {
  PENDING
  PAID
  OVERDUE
  CANCELLED
}

enum RecurrencePattern {
  ONE_TIME
  WEEKLY
  BIWEEKLY    // Quinzenal
  MONTHLY
  YEARLY
  CUSTOM
}

model Expense {
  id          String         @id @default(uuid())
  description String
  amount      Decimal        @db.Money
  dueDate     DateTime
  status      ExpenseStatus  @default(PENDING)

  // Recorrência
  recurrence  RecurrencePattern @default(ONE_TIME)
  customDays  Int?           // Para CUSTOM: repetir a cada X dias
  endDate     DateTime?      // Data fim da recorrência (opcional)

  // Links de pagamento
  paymentLink String?

  // Metadata flexível (JSON)
  metadata    Json?          // Ex: {"originalExpenseId": "uuid", "installment": 1}

  // Relações
  category    Category       @relation(fields: [categoryId], references: [id])
  categoryId  String
  group       Group          @relation(fields: [groupId], references: [id], onDelete: Cascade)
  groupId     String
  createdBy   User           @relation("ExpenseCreator", fields: [createdById], references: [id])
  createdById String

  payments      Payment[]
  notifications Notification[]

  // Auditoria
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  deletedAt   DateTime?      // Soft delete

  @@index([groupId, dueDate])
  @@index([status])
  @@index([createdById])
  @@map("expenses")
}

enum PaymentMethod {
  WHATSAPP
  APP
  MANUAL
}

model Payment {
  id           String        @id @default(uuid())
  amount       Decimal       @db.Money
  paidAt       DateTime      @default(now())
  method       PaymentMethod @default(APP)

  // Relações
  expense      Expense       @relation(fields: [expenseId], references: [id], onDelete: Cascade)
  expenseId    String
  paidBy       User          @relation(fields: [paidById], references: [id])
  paidById     String

  // Auditoria
  createdAt    DateTime      @default(now())

  @@index([expenseId])
  @@index([paidById])
  @@map("payments")
}

// ============================================================================
// NOTIFICAÇÕES
// ============================================================================

enum NotificationType {
  DUE_REMINDER      // X dias antes do vencimento
  OVERDUE_ALERT     // Após vencimento
  PAYMENT_CONFIRMED // Confirmação de pagamento
}

model Notification {
  id           String           @id @default(uuid())
  type         NotificationType
  sentAt       DateTime         @default(now())

  // WhatsApp tracking
  whatsappId   String?          // Message ID retornado pela API
  deliveredAt  DateTime?
  readAt       DateTime?

  // Relações
  expense      Expense          @relation(fields: [expenseId], references: [id], onDelete: Cascade)
  expenseId    String

  @@index([expenseId])
  @@map("notifications")
}

// ============================================================================
// CONFIGURAÇÕES DE NOTIFICAÇÃO
// ============================================================================

model NotificationSettings {
  id                  String   @id @default(uuid())

  // Timing de notificações
  daysBeforeDue       Int      @default(3)   // Notificar X dias antes
  firstOverdueAlert   Int      @default(1)   // Notificar X dias após vencimento
  secondOverdueAlert  Int      @default(3)   // Segunda notificação

  // Canais habilitados
  whatsappEnabled     Boolean  @default(true)
  pushEnabled         Boolean  @default(false) // Futura feature

  // Relações
  user                User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId              String   @unique

  // Auditoria
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  @@map("notification_settings")
}
```

### Relacionamentos e Cardinalidades

```
User 1──────────* GroupMember *──────────1 Group
User 1──────────* Payment
User 1──────────* Expense (createdBy)
User 1──────────1 NotificationSettings

Group 1─────────* Expense
Group 1─────────* Invite

Expense *───────1 Category
Expense 1───────* Payment
Expense 1───────* Notification

Invite *────────1 User (sender)
Invite *────────1 Group
```

---

## 🔐 Autenticação & Autorização

### Fluxo de Cadastro

```typescript
// POST /api/auth/register
interface RegisterDTO {
  email: string;
  password: string;
  name: string;
  phone: string;
  whatsappOptIn?: boolean;
}

// Resposta
interface RegisterResponse {
  user: {
    id: string;
    email: string;
    name: string;
    phone: string;
  };
  accessToken: string;
  refreshToken: string;
}
```

**Processo:**

1. Validar formato de email e senha (min 8 chars, 1 maiúscula, 1 número)
2. Verificar duplicidade de email/telefone
3. Hash da senha com bcrypt (salt rounds: 10)
4. Enviar OTP via SMS para confirmar telefone
5. Criar usuário no banco
6. Gerar JWT tokens (access: 15min, refresh: 7 dias)

### Verificação de WhatsApp (Opcional)

```typescript
// POST /api/auth/verify-whatsapp
interface VerifyWhatsAppDTO {
  phone: string;
}

// Sistema envia código via WhatsApp Business API
// Usuário responde com código no app

// POST /api/auth/confirm-whatsapp
interface ConfirmWhatsAppDTO {
  phone: string;
  code: string;
}
```

### Controle de Acesso (RBAC)

```typescript
// Permissões por Role

ADMIN:
  - Gerenciar membros (adicionar, remover, alterar roles)
  - Deletar grupo
  - Criar/editar/deletar qualquer despesa
  - Configurar notificações do grupo

MEMBER:
  - Criar despesas
  - Editar/deletar próprias despesas
  - Confirmar pagamento de qualquer despesa
  - Visualizar relatórios

VIEWER:
  - Visualizar despesas e relatórios
  - Não pode criar/editar/pagar despesas
```

### Guards (NestJS)

```typescript
// Exemplo de implementação
@UseGuards(JwtAuthGuard, GroupRoleGuard)
@RequireRole(GroupRole.ADMIN)
@Delete('groups/:groupId/members/:memberId')
async removeMember(@Param('groupId') groupId: string) {
  // Apenas ADMINs podem remover membros
}
```

---

## 📱 Funcionalidades Core

### 1. Gestão de Grupos

#### Criar Grupo

```typescript
// POST /api/groups
interface CreateGroupDTO {
  name: string;
}

// Response
interface GroupResponse {
  id: string;
  name: string;
  role: GroupRole; // ADMIN (criador)
  memberCount: number;
  createdAt: string;
}
```

**Regras de Negócio:**

- Máximo 5 grupos por usuário
- Nome obrigatório (max 50 caracteres)
- Criador automaticamente vira ADMIN

#### Gerar Convite

```typescript
// POST /api/groups/:groupId/invites
interface CreateInviteDTO {
  // Vazio - sistema gera automaticamente
}

// Response
interface InviteResponse {
  token: string;
  inviteLink: string; // Deep link: pingos://invite/{token}
  expiresAt: string;  // 3 dias
}
```

#### Aceitar Convite

```typescript
// POST /api/invites/:token/accept
// Autenticado: adiciona ao grupo
// Não autenticado: redireciona para cadastro

// Response
interface AcceptInviteResponse {
  group: {
    id: string;
    name: string;
    memberCount: number;
  };
  role: GroupRole; // MEMBER
}
```

**Regras de Validação:**

- Token válido e não expirado
- Usuário não pode estar no grupo já
- Verificar limite de 5 grupos do usuário

---

### 2. Gestão de Despesas

#### Criar Despesa

```typescript
// POST /api/expenses
interface CreateExpenseDTO {
  description: string;
  amount: number;
  dueDate: string; // ISO 8601
  categoryId: string;
  groupId: string;
  paymentLink?: string;

  // Recorrência
  recurrence: RecurrencePattern;
  customDays?: number;      // Se CUSTOM
  endDate?: string;         // Opcional
}

// Response
interface ExpenseResponse {
  id: string;
  description: string;
  amount: number;
  dueDate: string;
  status: ExpenseStatus;
  recurrence: RecurrencePattern;
  category: {
    id: string;
    name: string;
    icon: string;
  };
  createdBy: {
    id: string;
    name: string;
  };
  createdAt: string;
}
```

**Lógica de Recorrência (Pré-criação):**

```typescript
// Exemplo: Despesa mensal de Netflix
// dueDate: 2024-06-15
// recurrence: MONTHLY
// endDate: 2024-12-15

// Sistema cria automaticamente:
1. 2024-06-15 (original)
2. 2024-07-15
3. 2024-08-15
4. 2024-09-15
5. 2024-10-15
6. 2024-11-15
7. 2024-12-15

// Todas com status PENDING
// metadata: { originalExpenseId: "uuid-original", installment: N }
```

**Estratégia de Pré-criação:**

- Se `endDate` especificado: criar todas até essa data
- Se `endDate` null: criar próximos 12 meses
- Criar em transação para garantir atomicidade
- Job semanal cria novas instâncias se necessário

#### Editar Despesa Recorrente

```typescript
// PUT /api/expenses/:id
interface UpdateExpenseDTO {
  // ... campos editáveis
  applyToFuture?: boolean; // Aplicar mudanças a instâncias futuras
}
```

**Regras:**

- Editar instância única: apenas aquela despesa
- `applyToFuture=true`: atualiza todas instâncias futuras (status PENDING)
- Não pode editar despesas já pagas

#### Confirmar Pagamento

```typescript
// POST /api/expenses/:id/pay
interface PayExpenseDTO {
  amount?: number;  // Opcional: pagamento parcial
  paidAt?: string;  // Default: now()
}

// Response
interface PaymentResponse {
  payment: {
    id: string;
    amount: number;
    paidAt: string;
    method: PaymentMethod;
  };
  expense: {
    id: string;
    status: ExpenseStatus; // PAID
  };
}
```

**Regras:**

- Apenas membros do grupo podem pagar
- Notificar todos os membros do grupo
- Se `amount < expense.amount`: status permanece PENDING (pagamento parcial)
- Se soma de payments == expense.amount: status → PAID

---

### 3. Sistema de Notificações

#### Cron Job - Notificações de Vencimento

```typescript
// Executar diariamente às 09:00 BRT

@Cron('0 9 * * *')
async sendDueReminders() {
  // 1. Buscar despesas que vencem em X dias (configurável)
  const expenses = await this.getUpcomingExpenses();

  // 2. Para cada despesa, enviar notificação para todos membros
  for (const expense of expenses) {
    const members = await this.getGroupMembers(expense.groupId);

    for (const member of members) {
      if (member.user.whatsappOptIn) {
        await this.whatsappService.sendDueReminder(
          member.user.phone,
          expense
        );
      }
    }
  }
}

// Query otimizada
async getUpcomingExpenses() {
  // Busca despesas PENDING que vencem em X dias
  // Considera settings de cada usuário

  return this.prisma.expense.findMany({
    where: {
      status: 'PENDING',
      dueDate: {
        gte: new Date(),
        lte: addDays(new Date(), 3), // Default: 3 dias
      },
      deletedAt: null,
    },
    include: {
      category: true,
      group: {
        include: {
          members: {
            include: {
              user: {
                include: {
                  settings: true,
                },
              },
            },
          },
        },
      },
    },
  });
}
```

#### Template WhatsApp (Aprovado pelo Meta)

```
💳 *{expense_description}*

📅 Vencimento: {due_date}
💰 Valor: R$ {amount}

Para confirmar o pagamento, responda:
*PAGO-{expense_code}*

🏠 Grupo: {group_name}
```

**Exemplo Real:**

```
💳 *Netflix*

📅 Vencimento: 15/06/2024
💰 Valor: R$ 45,90

Para confirmar o pagamento, responda:
*PAGO-A7F9*

🏠 Grupo: Família Silva
```

#### Webhook WhatsApp - Receber Respostas

```typescript
// POST /webhooks/whatsapp (recebido do Meta)

interface WhatsAppWebhookPayload {
  entry: [{
    changes: [{
      value: {
        messages: [{
          from: string;      // Número do remetente
          text: {
            body: string;    // "PAGO-A7F9"
          };
          timestamp: string;
        }];
      };
    }];
  }];
}

@Post('webhooks/whatsapp')
async handleWhatsAppMessage(@Body() payload: WhatsAppWebhookPayload) {
  const message = payload.entry[0].changes[0].value.messages[0];
  const userPhone = message.from;
  const messageText = message.text.body.toUpperCase().trim();

  // 1. Identificar usuário
  const user = await this.findUserByPhone(userPhone);
  if (!user) {
    return this.sendMessage(userPhone, 'Usuário não encontrado.');
  }

  // 2. Parse da mensagem
  if (messageText.startsWith('PAGO-')) {
    const code = messageText.replace('PAGO-', '');
    await this.handlePaymentConfirmation(user, code, userPhone);
  } else {
    await this.sendMessage(userPhone, 'Comando não reconhecido. Use PAGO-{código}');
  }
}

async handlePaymentConfirmation(user: User, code: string, phone: string) {
  // 3. Localizar despesa pelo código
  const expense = await this.findExpenseByCode(code);

  if (!expense) {
    // Código inválido ou expirado
    const pendingExpenses = await this.getUserPendingExpenses(user.id);

    if (pendingExpenses.length === 0) {
      return this.sendMessage(phone, 'Você não tem contas pendentes.');
    }

    // Listar despesas pendentes
    let message = '❓ Código inválido. Suas contas pendentes:\n\n';
    pendingExpenses.forEach((exp, idx) => {
      message += `${idx + 1}. ${exp.description} - R$ ${exp.amount}\n`;
      message += `   Vence: ${formatDate(exp.dueDate)}\n`;
      message += `   Código: PAGO-${exp.code}\n\n`;
    });

    return this.sendMessage(phone, message);
  }

  // 4. Verificar se usuário pertence ao grupo
  const isMember = await this.isGroupMember(user.id, expense.groupId);
  if (!isMember) {
    return this.sendMessage(phone, 'Você não tem permissão para pagar esta conta.');
  }

  // 5. Registrar pagamento
  await this.createPayment({
    expenseId: expense.id,
    paidById: user.id,
    amount: expense.amount,
    method: 'WHATSAPP',
  });

  // 6. Notificar confirmação
  await this.sendMessage(
    phone,
    `✅ *Pagamento confirmado!*\n\n${expense.description} - R$ ${expense.amount}\n\nObrigado, ${user.name}!`
  );

  // 7. Notificar outros membros do grupo (opcional)
  await this.notifyGroupMembers(expense.groupId, user, expense);
}
```

**Geração de Códigos:**

```typescript
// Gerar código único de 4 caracteres
// Base36 (0-9, A-Z) para facilitar digitação

function generateExpenseCode(expenseId: string): string {
  const hash = createHash('sha256')
    .update(expenseId)
    .digest('hex');

  return hash.substring(0, 4).toUpperCase();
}

// Armazenar no campo metadata
metadata: {
  code: "A7F9",
  ...
}
```

---

### 4. Relatórios e Dashboard

#### Dashboard Consolidado

```typescript
// GET /api/reports/dashboard?groupId={groupId}&month={YYYY-MM}

interface DashboardResponse {
  summary: {
    totalPlanned: number;    // Soma de todas despesas do mês
    totalPaid: number;       // Soma de payments realizados
    totalPending: number;    // Diferença
    overdueCount: number;    // Quantidade de despesas vencidas
  };

  byCategory: Array<{
    category: {
      id: string;
      name: string;
      icon: string;
      color: string;
    };
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
    percentage: number;      // % do total
  }>;

  byMember: Array<{
    user: {
      id: string;
      name: string;
    };
    paymentsCount: number;
    totalPaid: number;
  }>;

  recentExpenses: Array<ExpenseResponse>; // Últimas 10
}
```

#### Relatórios Gráficos (MVP)

**1. Gráfico de Pizza - Despesas por Categoria**

```typescript
// GET /api/reports/by-category?groupId={groupId}&period={month|year}

interface CategoryReportResponse {
  categories: Array<{
    name: string;
    amount: number;
    percentage: number;
    color: string;
  }>;
  chartData: {
    labels: string[];        // ["Alimentação", "Transporte", ...]
    values: number[];        // [1200, 800, ...]
    colors: string[];        // ["#FF6384", "#36A2EB", ...]
  };
}
```

**2. Gráfico de Linhas - Tendência Temporal**

```typescript
// GET /api/reports/trend?groupId={groupId}&months={6}

interface TrendReportResponse {
  months: string[];          // ["Jan", "Fev", "Mar", ...]
  planned: number[];         // Valores planejados
  actual: number[];          // Valores pagos
  chartData: {
    labels: string[];
    datasets: [{
      label: "Planejado";
      data: number[];
    }, {
      label: "Realizado";
      data: number[];
    }];
  };
}
```

**3. Ranking de Contribuição**

```typescript
// GET /api/reports/members?groupId={groupId}&month={YYYY-MM}

interface MemberReportResponse {
  members: Array<{
    user: {
      id: string;
      name: string;
    };
    totalPaid: number;
    paymentsCount: number;
    percentage: number;      // % do total do grupo
    rank: number;            // Posição no ranking
  }>;
}
```

---

### 5. Configurações de Notificação

```typescript
// GET /api/settings/notifications
// PUT /api/settings/notifications

interface NotificationSettingsDTO {
  daysBeforeDue: number;       // 1-7 dias
  firstOverdueAlert: number;   // 1-7 dias
  secondOverdueAlert: number;  // 1-30 dias
  whatsappEnabled: boolean;
  pushEnabled: boolean;        // Futuro
}

// Defaults
{
  daysBeforeDue: 3,
  firstOverdueAlert: 1,
  secondOverdueAlert: 3,
  whatsappEnabled: true,
  pushEnabled: false
}
```

**Tela no App (React Native):**

```tsx
<SettingsScreen>
  <Section title="Notificações WhatsApp">
    <Toggle
      label="Receber notificações"
      value={whatsappEnabled}
    />

    <Slider
      label="Lembrete antes do vencimento"
      value={daysBeforeDue}
      min={1}
      max={7}
      suffix="dias"
    />

    <Slider
      label="1º alerta de atraso"
      value={firstOverdueAlert}
      min={1}
      max={7}
      suffix="dias após vencimento"
    />

    <Slider
      label="2º alerta de atraso"
      value={secondOverdueAlert}
      min={1}
      max={30}
      suffix="dias após vencimento"
    />
  </Section>
</SettingsScreen>
```

---

## 🎨 Interface Mobile (React Native)

### Estrutura de Navegação

```
App Navigator (Stack)
├── Auth Stack
│   ├── Login Screen
│   ├── Register Screen
│   └── Verify Phone Screen
│
└── Main Tab Navigator
    ├── Home (Dashboard)
    ├── Expenses
    │   ├── Expenses List
    │   ├── Expense Details
    │   ├── Create Expense
    │   └── Edit Expense
    ├── Reports
    │   ├── Category Chart
    │   ├── Trend Chart
    │   └── Members Ranking
    ├── Groups
    │   ├── Groups List
    │   ├── Group Details
    │   ├── Create Group
    │   └── Invite Members
    └── Profile
        ├── User Settings
        ├── Notification Settings
        └── About
```

### Componentes Principais

#### 1. Dashboard Home

```tsx
<HomeScreen>
  <Header>
    <GroupSelector /> {/* Dropdown de grupos */}
    <MonthSelector /> {/* Seletor de mês */}
  </Header>

  <SummaryCards>
    <Card label="Planejado" value="R$ 2.500,00" />
    <Card label="Pago" value="R$ 1.800,00" status="success" />
    <Card label="Pendente" value="R$ 700,00" status="warning" />
    <Card label="Atrasadas" value="3" status="error" />
  </SummaryCards>

  <QuickActions>
    <Button icon="plus" label="Nova Despesa" primary />
    <Button icon="chart" label="Relatórios" />
  </QuickActions>

  <Section title="Próximos Vencimentos">
    <ExpenseCard expense={...} />
    <ExpenseCard expense={...} />
  </Section>

  <Section title="Despesas por Categoria">
    <MiniPieChart data={...} />
  </Section>
</HomeScreen>
```

#### 2. Lista de Despesas

```tsx
<ExpensesScreen>
  <FilterBar>
    <CategoryFilter />
    <StatusFilter />
    <DateRangeFilter />
  </FilterBar>

  <ExpensesList>
    <ExpenseCard
      description="Netflix"
      amount={45.90}
      dueDate="2024-06-15"
      status="PENDING"
      category={{ name: "Entretenimento", icon: "tv" }}
      onPress={() => navigate('ExpenseDetails', { id })}
      onPayPress={() => handlePay(id)}
    />
    {/* ... mais despesas */}
  </ExpensesList>

  <FAB icon="plus" onPress={() => navigate('CreateExpense')} />
</ExpensesScreen>
```

#### 3. Criar Despesa

```tsx
<CreateExpenseScreen>
  <Form>
    <Input
      label="Descrição"
      placeholder="Ex: Netflix"
      value={description}
    />

    <CurrencyInput
      label="Valor"
      value={amount}
    />

    <DatePicker
      label="Vencimento"
      value={dueDate}
    />

    <Picker
      label="Categoria"
      options={categories}
      value={categoryId}
    />

    <Picker
      label="Recorrência"
      options={[
        { label: "Única", value: "ONE_TIME" },
        { label: "Semanal", value: "WEEKLY" },
        { label: "Quinzenal", value: "BIWEEKLY" },
        { label: "Mensal", value: "MONTHLY" },
        { label: "Anual", value: "YEARLY" },
        { label: "Personalizada", value: "CUSTOM" },
      ]}
      value={recurrence}
    />

    {recurrence === 'CUSTOM' && (
      <Input
        label="Repetir a cada X dias"
        keyboardType="numeric"
        value={customDays}
      />
    )}

    {recurrence !== 'ONE_TIME' && (
      <DatePicker
        label="Repetir até (opcional)"
        value={endDate}
      />
    )}

    <Input
      label="Link de Pagamento (opcional)"
      placeholder="Cole o link PIX ou boleto"
      value={paymentLink}
    />
  </Form>

  <Button
    label="Criar Despesa"
    onPress={handleSubmit}
    loading={isSubmitting}
  />
</CreateExpenseScreen>
```

#### 4. Relatórios

```tsx
<ReportsScreen>
  <TabView>
    <Tab label="Por Categoria">
      <PieChart
        data={categoryData}
        colors={categoryColors}
      />
      <CategoryList data={categoryData} />
    </Tab>

    <Tab label="Tendência">
      <LineChart
        data={trendData}
        datasets={[
          { label: "Planejado", color: "#4CAF50" },
          { label: "Realizado", color: "#2196F3" },
        ]}
      />
      <Legend />
    </Tab>

    <Tab label="Membros">
      <MemberRanking data={memberData} />
    </Tab>
  </TabView>

  <FilterBar>
    <MonthPicker />
    <ExportButton formats={['PDF', 'Excel']} /> {/* Futuro */}
  </FilterBar>
</ReportsScreen>
```

### Design System

**Paleta de Cores:**

```typescript
const colors = {
  primary: '#6200EE',      // Roxo principal
  secondary: '#03DAC6',    // Teal

  success: '#4CAF50',      // Verde (pago)
  warning: '#FF9800',      // Laranja (pendente)
  error: '#F44336',        // Vermelho (atrasado)
  info: '#2196F3',         // Azul (informação)

  background: '#FFFFFF',
  surface: '#F5F5F5',
  text: {
    primary: '#212121',
    secondary: '#757575',
    disabled: '#BDBDBD',
  },
};
```

**Tipografia:**

```typescript
const typography = {
  h1: { fontSize: 32, fontWeight: '700' },
  h2: { fontSize: 24, fontWeight: '600' },
  h3: { fontSize: 20, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  caption: { fontSize: 14, fontWeight: '400' },
};
```

**Componentes Reutilizáveis:**

- Button (primary, secondary, outline, text)
- Card (elevation, pressable)
- Input (text, currency, date, picker)
- ExpenseCard (compacto, completo)
- Chart (pie, line, bar)
- Avatar (usuário, grupo)
- Badge (status, contador)
- FAB (floating action button)

---

## 🚀 Roadmap de Implementação

### Fase 1: Fundação (4 semanas)

**Objetivo:** Infraestrutura básica e autenticação

**Backend:**

- [x] Setup NestJS + Prisma + PostgreSQL
- [ ] Implementar módulo de autenticação (email/senha)
- [ ] Implementar OTP via SMS (Twilio/AWS SNS)
- [ ] Setup JWT (access + refresh tokens)
- [ ] CRUD de usuários com soft delete
- [ ] Setup Docker + Docker Compose
- [ ] CI/CD com GitHub Actions

**Frontend:**

- [ ] Setup React Native (Expo ou bare)
- [ ] Estrutura de navegação (Stack + Tabs)
- [ ] Design System (cores, tipografia, componentes base)
- [ ] Telas de autenticação (Login, Register, Verify)
- [ ] Context API para autenticação
- [ ] Integração com backend (Axios/Fetch)

**Infraestrutura:**

- [ ] Setup GCP (Cloud SQL, Cloud Run)
- [ ] Configurar domínio e SSL
- [ ] Setup de staging + production

**Deliverables:**

- App funcional com login/cadastro
- Backend deployado em GCP
- Pipeline CI/CD ativo

---

### Fase 2: Grupos e Despesas (5 semanas)

**Objetivo:** Funcionalidades core de gestão

**Backend:**

- [ ] CRUD de grupos (criar, listar, editar, deletar)
- [ ] Sistema de convites (gerar token, validar, aceitar)
- [ ] CRUD de categorias (pré-definidas + personalizadas)
- [ ] CRUD de despesas (com validação de permissões)
- [ ] Lógica de recorrência (pré-criação de instâncias)
- [ ] Job de manutenção de recorrências (criar instâncias futuras)
- [ ] Sistema de pagamentos (registrar, validar, parciais)

**Frontend:**

- [ ] Tela de grupos (listar, criar, detalhes)
- [ ] Fluxo de convite (gerar link, compartilhar)
- [ ] Fluxo de aceite de convite (deep link)
- [ ] Tela de despesas (listar, filtrar, ordenar)
- [ ] Formulário de criação de despesas (com recorrência)
- [ ] Confirmação de pagamento (modal)
- [ ] Dashboard home (cards de resumo)

**Deliverables:**

- Usuários podem criar grupos e convidar membros
- Criação de despesas pontuais e recorrentes
- Confirmação de pagamento via app

---

### Fase 3: Integração WhatsApp (4 semanas)

**Objetivo:** Notificações e confirmação via WhatsApp

**Backend:**

- [ ] Setup WhatsApp Business API (Meta)
- [ ] Aprovação de templates de mensagem
- [ ] Implementar serviço de envio de mensagens
- [ ] Webhook para receber respostas
- [ ] Parser de mensagens (identificar comandos)
- [ ] Lógica de confirmação de pagamento via WhatsApp
- [ ] Sistema de códigos únicos para despesas
- [ ] Cron job de notificações (vencimento, atraso)
- [ ] Tracking de notificações (enviadas, lidas)

**Frontend:**

- [ ] Tela de opt-in para WhatsApp
- [ ] Fluxo de verificação de número
- [ ] Configurações de notificação
- [ ] Exibir histórico de notificações enviadas

**Deliverables:**

- Notificações automáticas via WhatsApp
- Confirmação de pagamento via resposta no WhatsApp
- Usuários podem configurar preferências de notificação

---

### Fase 4: Relatórios e Dashboard (3 semanas)

**Objetivo:** Visualização de dados e insights

**Backend:**

- [ ] Endpoints de relatórios (dashboard, categorias, membros)
- [ ] Queries otimizadas com agregações
- [ ] Cache de relatórios (Redis opcional)
- [ ] Geração de dados para gráficos

**Frontend:**

- [ ] Biblioteca de gráficos (react-native-chart-kit)
- [ ] Gráfico de pizza (categorias)
- [ ] Gráfico de linhas (tendência temporal)
- [ ] Ranking de membros
- [ ] Dashboard consolidado
- [ ] Filtros de período
- [ ] Animações de transição

**Deliverables:**

- Dashboard completo com métricas consolidadas
- Relatórios gráficos (pizza, linhas)
- Análise por categoria e por membro

---

### Fase 5: Refinamentos e MVP (2 semanas)

**Objetivo:** Polimento e lançamento MVP

**Backend:**

- [ ] Implementar rate limiting (proteção contra abuso)
- [ ] Logs estruturados (Winston/Pino)
- [ ] Health checks (/health, /ready)
- [ ] Testes automatizados (Jest + Supertest)
- [ ] Documentação API (Swagger)

**Frontend:**

- [ ] Tratamento de erros global
- [ ] Loading states consistentes
- [ ] Empty states (listas vazias)
- [ ] Feedback visual (toasts, snackbars)
- [ ] Acessibilidade (labels, contrast)
- [ ] Testes E2E (Detox opcional)

**QA:**

- [ ] Testes funcionais completos
- [ ] Testes de fluxos críticos
- [ ] Testes de integração WhatsApp
- [ ] Testes de permissões e segurança
- [ ] Testes de performance (carga)

**Deliverables:**

- MVP estável e testado
- Documentação completa
- App pronto para beta testers

---

### Pós-MVP (Backlog)

**Features Planejadas:**

- [ ] Divisão de pagamento entre membros
- [ ] Upload de comprovantes/notas fiscais
- [ ] Geração automática de QR Code PIX
- [ ] OCR para extrair valor de boletos
- [ ] Notificações push in-app
- [ ] Exportação de relatórios (PDF/Excel)
- [ ] Integração com bancos (Open Finance)
- [ ] Modo offline (sync quando online)
- [ ] Temas (light/dark mode)
- [ ] Multi-idioma (i18n)

**Melhorias Técnicas:**

- [ ] Monitoramento (Sentry, Datadog)
- [ ] Analytics (Firebase, Mixpanel)
- [ ] Cache distribuído (Redis)
- [ ] CDN para assets
- [ ] WebSockets (notificações real-time)

---

## 🔒 Segurança e Compliance

### LGPD - Lei Geral de Proteção de Dados

#### Dados Coletados

```yaml
Dados Pessoais:
  - Nome completo
  - Email
  - Telefone
  - Senha (hash bcrypt)

Dados Financeiros:
  - Despesas (descrição, valor, vencimento)
  - Histórico de pagamentos
  - Relatórios consolidados

Dados de Uso:
  - Logs de acesso (IP, timestamps)
  - Histórico de notificações
```

#### Medidas de Proteção

```yaml
Criptografia:
  - Em trânsito: TLS 1.3 (HTTPS)
  - Em repouso: PostgreSQL encryption at rest (GCP)
  - Senhas: bcrypt (salt rounds: 10)
  - Tokens: JWT assinados com HS256

Controle de Acesso:
  - RBAC (Role-Based Access Control)
  - JWT com expiração curta (15min)
  - Refresh tokens com rotação
  - Rate limiting por IP e por usuário

Auditoria:
  - Logs de acesso a dados sensíveis
  - Rastreamento de criação/edição de despesas
  - Histórico de alterações de permissões

Backup e Recuperação:
  - Backups semanais automáticos
  - Retenção de 30 dias
  - Testes de restore trimestrais

Anonimização:
  - Dados deletados (soft delete) são anonimizados após 90 dias
  - Relatórios agregados não expõem dados individuais
```

#### Direitos dos Titulares (Art. 18 LGPD)

```typescript
// Implementar endpoints

// 1. Direito de acesso
GET /api/gdpr/my-data
// Retorna todos os dados do usuário em JSON

// 2. Direito de retificação
PUT /api/users/me
// Permite atualizar dados pessoais

// 3. Direito de eliminação
DELETE /api/users/me
// Soft delete + anonimização agendada

// 4. Direito de portabilidade
GET /api/gdpr/export
// Exporta dados em formato JSON/CSV

// 5. Direito de oposição
PUT /api/users/me/consent
// Gerenciar consentimentos (WhatsApp opt-in/out)
```

#### Termos de Uso e Política de Privacidade

- [ ] Redigir Termos de Uso
- [ ] Redigir Política de Privacidade (LGPD compliant)
- [ ] Implementar tela de aceite no cadastro
- [ ] Manter versões históricas dos termos
- [ ] Notificar usuários sobre mudanças nos termos

---

### Segurança Backend

#### Proteções Implementadas

```typescript
// 1. Helmet - Headers de segurança
app.use(helmet());

// 2. CORS - Controle de origem
app.enableCors({
  origin: ['https://app.pingos.com', 'pingos://'],
  credentials: true,
});

// 3. Rate Limiting
@Throttle(10, 60) // 10 requests por minuto
@Post('login')

// 4. Validação de entrada (class-validator)
class CreateExpenseDTO {
  @IsString()
  @MaxLength(100)
  description: string;

  @IsNumber()
  @Min(0.01)
  @Max(999999)
  amount: number;
}

// 5. Sanitização de queries SQL (Prisma previne SQL injection)

// 6. Secrets em variáveis de ambiente
DATABASE_URL=postgresql://...
JWT_SECRET=...
WHATSAPP_API_KEY=...
```

#### Testes de Segurança

- [ ] Análise de dependências (Snyk, Dependabot)
- [ ] Scan de vulnerabilidades (OWASP ZAP)
- [ ] Testes de penetração (pentest)
- [ ] Revisão de código (security checklist)

---

## 📊 Estimativas e Custos

### Esforço de Desenvolvimento

```yaml
Fase 1 - Fundação: 4 semanas
  Backend: 2 semanas (1 dev)
  Frontend: 2 semanas (1 dev)
  Infra: 3 dias (DevOps)

Fase 2 - Grupos e Despesas: 5 semanas
  Backend: 3 semanas (1 dev)
  Frontend: 3 semanas (1 dev)

Fase 3 - WhatsApp: 4 semanas
  Backend: 2.5 semanas (1 dev)
  Frontend: 1.5 semanas (1 dev)

Fase 4 - Relatórios: 3 semanas
  Backend: 1 semana (1 dev)
  Frontend: 2 semanas (1 dev)

Fase 5 - Refinamentos: 2 semanas
  Backend: 1 semana (1 dev)
  Frontend: 1 semana (1 dev)
  QA: 1 semana (1 QA)

Total: ~18 semanas (~4.5 meses)
```

### Custos Operacionais (Estimativa Mensal)

```yaml
Infraestrutura GCP:
  Cloud SQL (db-f1-micro): ~$25/mês
  Cloud Run (backend): ~$20/mês (estimativa baixa)
  Cloud Storage: ~$5/mês
  Rede/Egress: ~$10/mês
  Total GCP: ~$60/mês

WhatsApp Business API:
  Setup: $0 (conta gratuita)
  Conversas iniciadas pelo negócio: R$ 0,30/conversa
  Estimativa (10 grupos × 5 membros × 10 notif/mês): R$ 150/mês

SMS Gateway (OTP):
  Twilio/AWS SNS: ~R$ 0,10/SMS
  Estimativa (20 cadastros/mês): R$ 2/mês

Ferramentas:
  GitHub: $0 (plan gratuito)
  Domínio: R$ 40/ano = R$ 3,33/mês

Total Mensal Estimado: ~R$ 350/mês (≈ $70)

IMPORTANTE: Custos aumentam com escala
- 100 grupos: ~R$ 1.500/mês
- 1000 grupos: ~R$ 15.000/mês
```

### Monetização (Freemium)

**Plano Gratuito:**

- Máximo 5 grupos
- Máximo 10 membros por grupo
- 50 despesas ativas por grupo
- Notificações WhatsApp básicas
- Relatórios simples

**Plano Premium (R$ 9,90/mês):**

- Grupos ilimitados
- Membros ilimitados
- Despesas ilimitadas
- Notificações prioritárias
- Relatórios avançados (exportação PDF/Excel)
- Upload de comprovantes
- Divisão de pagamento entre membros
- Suporte prioritário

**Plano Família (R$ 19,90/mês):**

- Tudo do Premium
- Até 5 usuários premium na mesma família
- Dashboard consolidado multi-usuário
- Análise preditiva de gastos
- Alertas inteligentes

---

## 🧪 Testes

### Estratégia de Testes

```yaml
Backend:
  - Unitários: Jest (70%+ coverage)
  - Integração: Supertest
  - E2E: Testes de fluxos críticos

Frontend:
  - Unitários: Jest + React Testing Library
  - Componentes: Storybook (opcional)
  - E2E: Detox (opcional para MVP)

Manuais:
  - Fluxos críticos (cadastro, despesas, pagamento)
  - Testes em dispositivos reais (iOS + Android)
  - Testes de integração WhatsApp
```

### Casos de Teste Críticos

#### 1. Autenticação

- [ ] Cadastro com email válido
- [ ] Cadastro com email duplicado (deve falhar)
- [ ] Login com credenciais corretas
- [ ] Login com credenciais incorretas (deve falhar)
- [ ] Verificação de telefone via OTP
- [ ] Expiração de tokens (access + refresh)

#### 2. Grupos

- [ ] Criar grupo (usuário vira ADMIN)
- [ ] Criar 6º grupo (deve falhar - limite de 5)
- [ ] Gerar convite com expiração de 3 dias
- [ ] Aceitar convite válido (usuário vira MEMBER)
- [ ] Aceitar convite expirado (deve falhar)
- [ ] Remover membro (apenas ADMIN)
- [ ] Deletar grupo (apenas ADMIN)

#### 3. Despesas

- [ ] Criar despesa pontual (ONE_TIME)
- [ ] Criar despesa recorrente mensal (12 instâncias)
- [ ] Editar despesa única
- [ ] Editar despesa recorrente (aplicar a futuras)
- [ ] Deletar despesa (soft delete)
- [ ] Confirmar pagamento total
- [ ] Confirmar pagamento parcial
- [ ] Pagamento por usuário não membro (deve falhar)

#### 4. WhatsApp

- [ ] Enviar notificação 3 dias antes do vencimento
- [ ] Receber resposta "PAGO-{code}" e registrar pagamento
- [ ] Receber código inválido (listar despesas pendentes)
- [ ] Enviar alerta de atraso (1 dia após vencimento)
- [ ] Enviar segundo alerta (3 dias após vencimento)
- [ ] Opt-out de notificações WhatsApp

#### 5. Relatórios

- [ ] Dashboard consolidado (totais corretos)
- [ ] Relatório por categoria (soma correta)
- [ ] Relatório de tendência (6 meses)
- [ ] Ranking de membros (ordenação correta)
- [ ] Filtros de período

---

## 📚 Documentação

### Documentação Técnica

- [x] Especificação técnica completa (este documento)
- [ ] Documentação da API (Swagger/OpenAPI)
- [ ] Guia de setup do ambiente de desenvolvimento
- [ ] Guia de deployment (GCP)
- [ ] Guia de contribuição (se open source)

### Documentação de Usuário

- [ ] Manual do usuário (in-app help)
- [ ] FAQ (perguntas frequentes)
- [ ] Tutoriais em vídeo (onboarding)
- [ ] Documentação de comandos WhatsApp

### Documentação Legal

- [ ] Termos de Uso
- [ ] Política de Privacidade (LGPD)
- [ ] Política de Cookies (se aplicável)

---

## 🎯 Próximos Passos

### Imediato (Esta Semana)

1. **Revisar e aprovar especificação** ✅
2. **Setup do repositório Git**
   - Criar repositório no GitHub
   - Configurar .gitignore
   - Adicionar README inicial
3. **Setup do ambiente de desenvolvimento**
   - Instalar dependências (Node.js, PostgreSQL, Docker)
   - Configurar variáveis de ambiente
   - Testar conexão com banco de dados

### Curto Prazo (Próximas 2 Semanas)

4. **Iniciar Fase 1 - Fundação**
   - Setup do projeto NestJS
   - Configurar Prisma + PostgreSQL
   - Implementar módulo de autenticação
   - Setup do projeto React Native
   - Criar telas de autenticação

### Médio Prazo (Próximo Mês)

5. **Continuar Fase 1 e iniciar Fase 2**
   - Finalizar autenticação (OTP, JWT)
   - Implementar CRUD de grupos
   - Implementar sistema de convites
   - Criar telas de grupos no app

### Longo Prazo (3-4 Meses)

6. **Completar MVP e lançar beta**
   - Finalizar todas as fases (1-5)
   - Realizar testes completos (QA)
   - Deploy em produção (GCP)
   - Recrutar beta testers (10 usuários)
   - Coletar feedback e iterar

---

## 📞 Contatos e Recursos

### Links Importantes

- **WhatsApp Business API**: <https://business.whatsapp.com/>
- **Meta Business Plataforma**: <https://business.facebook.com/>
- **GCP Documentation**: <https://cloud.google.com/docs>
- **NestJS Documentation**: <https://docs.nestjs.com/>
- **Prisma Documentation**: <https://www.prisma.io/docs>
- **React Native Documentation**: <https://reactnative.dev/docs>

### Ferramentas Recomendadas

- **IDE**: VS Code com extensões (ESLint, Prettier, Prisma)
- **API Testing**: Insomnia ou Postman
- **Database Client**: DBeaver ou Postico
- **Design**: Figma (protótipos de telas)
- **Project Management**: GitHub Projects, Trello, ou Linear

---

## 📝 Changelog

### v1.0 - 2025-10-28

- ✅ Especificação técnica inicial completa
- ✅ Decisões arquiteturais confirmadas
- ✅ Schema Prisma finalizado
- ✅ Roadmap de implementação definido
- ✅ Estimativas de custos e esforço

---

## 🤝 Aprovação

**Especificação revisada e aprovada por:**

- [ ] Product Owner
- [ ] Tech Lead
- [ ] UX/UI Designer (se aplicável)

**Data de aprovação:** _****/****_/_____

**Assinatura:** _____________________________

---

_Documento gerado por Claude Code - SuperClaude Framework_
_Última atualização: 2025-10-28_
