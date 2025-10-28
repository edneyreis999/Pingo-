# 🏗️ Pingos - Arquitetura de Sistema (MVP Web)

## Visão Geral

Pingos é um sistema de gestão financeira compartilhada construído com **Domain-Driven Design (DDD)** e **Clean Architecture**, com separação clara entre lógica de domínio e infraestrutura.

## 🎯 Bounded Contexts

```
┌─────────────────────────────────────────────┐
│             Sistemas Externos               │
│  ┌─────────┐ ┌──────────┐ ┌─────────────┐  │
│  │Frontend │ │Email     │ │ (Futuro     │  │
│  │   Web   │ │Service   │ │  WhatsApp)  │  │
│  └─────────┘ └──────────┘ └─────────────┘  │
└─────────────────────────────────────────────┘
              │        │
              ▼        ▼
┌─────────────────────────────────────────────┐
│        Backend: Pingos Admin API            │
│                                             │
│  ┌─────────────────────────────────────┐   │
│  │       Presentation Layer            │   │
│  │   (NestJS Controllers & DTOs)       │   │
│  └─────────────────────────────────────┘   │
│                    │                       │
│  ┌─────────────────────────────────────┐   │
│  │       Application Layer             │   │
│  │      (Use Cases & Events)           │   │
│  └─────────────────────────────────────┘   │
│                    │                       │
│  ┌─────────────────────────────────────┐   │
│  │          Domain Layer               │   │
│  │    (Entities & Value Objects)       │   │
│  └─────────────────────────────────────┘   │
│                    │                       │
│  ┌─────────────────────────────────────┐   │
│  │      Infrastructure Layer           │   │
│  │  (Database, Email, Storage)         │   │
│  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

## 📦 Arquitetura de Domínio

### Bounded Contexts (Contextos Delimitados)

#### 1. **Identity & Access Management**

- **Aggregate**: `User`
- **Responsabilidades**: Autenticação, registro, verificação de email
- **Value Objects**: `Email`, `Password`
- **Events**: `UserRegisteredEvent`, `UserEmailVerifiedEvent`

#### 2. **Group Management**

- **Aggregate**: `Group`
- **Responsabilidades**: Grupos compartilhados, convites, membros
- **Value Objects**: `InviteToken`
- **Events**: `GroupCreatedEvent`, `MemberAddedEvent`

#### 3. **Expense Management**

- **Aggregate**: `Expense`
- **Responsabilidades**: Despesas, recorrência, pagamentos
- **Value Objects**: `Money`, `RecurrencePattern`
- **Events**: `ExpenseCreatedEvent`, `ExpensePaidEvent`

#### 4. **Category Management**

- **Aggregate**: `Category`
- **Responsabilidades**: Categorização, organização hierárquica
- **Use Cases**: CRUD de categorias

## 🔧 Stack Tecnológico

### Framework & Linguagem

- **Backend**: NestJS 10+ com TypeScript
- **Arquitetura**: Clean Architecture + DDD
- **Design Patterns**: CQRS, Repository Pattern, Domain Events

### Frontend

- **Framework**: Next.js 14+ com React 18+
- **Styling**: Tailwind CSS
- **State Management**: React Query + Context API
- **Forms**: React Hook Form + Zod

### Infrastructure

- **Database**: PostgreSQL 15+ com Sequelize ORM
- **Email**: Nodemailer (Gmail SMTP ou SendGrid)
- **Storage**: Sistema de arquivos local (futuro: GCS)
- **Authentication**: JWT tokens
- **Testing**: Jest para unit/integration/e2e

### Dependências Principais

```json
{
  "@nestjs/core": "^10.0.0",
  "@nestjs/sequelize": "^10.0.0",
  "@nestjs/jwt": "^10.2.0",
  "sequelize-typescript": "^2.1.5",
  "pg": "^8.11.0",
  "nodemailer": "^6.9.0",
  "class-validator": "^0.14.0",
  "class-transformer": "^0.5.1"
}
```

## 🏛️ Responsabilidades das Camadas

### 1. Domain Layer (`src/core/*/domain/`)

**Propósito**: Regras de negócio e lógica de domínio

- **Entities/Aggregates**: Objetos de negócio centrais
- **Value Objects**: Conceitos de domínio imutáveis
- **Domain Events**: Eventos de negócio para processamento assíncrono
- **Domain Services**: Operações complexas de negócio

**Exemplo de Estrutura**:

```
src/core/expense/domain/
├── expense.aggregate.ts
├── expense-id.vo.ts
├── money.vo.ts
├── recurrence-pattern.vo.ts
├── expense-status.enum.ts
└── expense-created.event.ts
```

### 2. Application Layer (`src/core/*/application/`)

**Propósito**: Orquestração de casos de uso

- **Use Cases**: Regras de negócio específicas da aplicação
- **DTOs (Input/Output)**: Objetos de transferência de dados
- **Validators**: Lógica de validação entre entidades
- **Event Handlers**: Processamento de eventos de domínio

**Exemplo de Estrutura**:

```
src/core/expense/application/
├── use-cases/
│   ├── create-expense/
│   │   ├── create-expense.use-case.ts
│   │   ├── create-expense.input.ts
│   │   └── create-expense.output.ts
│   ├── list-expenses/
│   └── pay-expense/
├── validations/
└── event-handlers/
```

### 3. Infrastructure Layer (`src/core/*/infra/`)

**Propósito**: Integração com sistemas externos

- **Repositories**: Implementação de persistência de dados
- **Models**: Modelos de entidade do Sequelize
- **Migrations**: Evolução do schema do banco de dados

**Exemplo de Estrutura**:

```
src/core/expense/infra/
├── db/
│   └── sequelize/
│       ├── expense.model.ts
│       ├── expense.repository.ts
│       └── migrations/
│           └── YYYY.MM.DD.create-expenses-table.ts
└── email/
    └── expense-email.service.ts
```

### 4. Presentation Layer (`src/nest-modules/`)

**Propósito**: API HTTP e interfaces externas

- **Controllers**: Manipuladores de endpoint REST
- **DTOs**: Estruturas de dados de request/response
- **Guards**: Autenticação e autorização
- **Interceptors**: Preocupações transversais

**Exemplo de Estrutura**:

```
src/nest-modules/
├── expenses-module/
│   ├── expenses.controller.ts
│   ├── expenses.module.ts
│   ├── dto/
│   │   ├── create-expense.dto.ts
│   │   └── expense-response.dto.ts
│   └── presenters/
│       └── expense.presenter.ts
├── groups-module/
├── auth-module/
└── shared-module/
```

## 🔄 Padrões de Fluxo de Dados

### Fluxo de Comando (Operações de Escrita)

```
HTTP Request → Controller → DTO Validation → Use Case → Domain Logic → Repository → Database
                                ↓
                            Event Emission → Event Handler → Side Effects (Email, etc)
```

### Fluxo de Consulta (Operações de Leitura)

```
HTTP Request → Controller → Use Case → Repository → Database → Response DTO → HTTP Response
```

### Fluxo de Processamento de Eventos

```
Domain Event → Event Emitter → Event Handler → External Service (Email)
```

## 🚀 Arquitetura de Deployment

### Ambiente de Desenvolvimento

**docker-compose.dev.yaml**:

```yaml
services:
  app:
    build: .
    ports: ["3000:3000"]
    volumes: ["./src:/app/src"]
    depends_on: [db]

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: pingos_dev
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports: ["5432:5432"]
    volumes: ["postgres-data:/var/lib/postgresql/data"]

  frontend:
    build: ./frontend
    ports: ["3001:3000"]
    depends_on: [app]

volumes:
  postgres-data:
```

### Considerações de Produção (Futuro)

- **Container Registry**: Imagens Docker no GCP Container Registry
- **Load Balancing**: Cloud Run ou GKE
- **Monitoring**: Health checks e métricas
- **CI/CD**: GitHub Actions

## 🔐 Arquitetura de Segurança

### Fluxo de Autenticação

```
Client → Email/Password → Backend → Validate → Generate JWT → Client stores token
                                      ↓
                                 Email verification link sent
```

### Fluxo de Verificação de Email

```
1. User registers → Email sent with verification link
2. User clicks link → Backend validates token → Activates account
3. User can login → JWT token issued
```

### Padrões de Autorização

- **JWT Token Validation**
- **Role-Based Access Control (RBAC)**: ADMIN, MEMBER, VIEWER
- **Resource-level permissions**: Usuário só acessa seus grupos

## 📊 Otimizações de Performance

### Otimização de Banco de Dados

- **Indexação**: Queries otimizadas para busca de despesas
- **Connection Pooling**: Conexões eficientes com o banco
- **Migrations**: Versionamento e evolução de schema

### Estratégia de Caching (Futuro)

- **Caching em nível de aplicação** para dados frequentes
- **CDN** para assets estáticos

## 🧪 Estratégia de Testes

### Pirâmide de Testes

- **Testes Unitários**: Lógica de domínio e casos de uso
- **Testes de Integração**: Camada de banco de dados e repositórios
- **Testes E2E**: Workflow completo da API

### Organização de Testes

```
test/
├── e2e/              # Testes end-to-end da API
│   ├── users.e2e-spec.ts
│   ├── groups.e2e-spec.ts
│   └── expenses.e2e-spec.ts
└── src/core/         # Testes unitários e de integração
    ├── user/
    ├── group/
    ├── expense/
    └── category/
```

## 📈 Padrões de Escalabilidade

### Escalabilidade Horizontal

- **Design stateless da aplicação**
- **Connection pooling de banco de dados**
- **Processamento assíncrono baseado em eventos**

### Escalabilidade Vertical

- **Padrões de query otimizados**
- **Uso eficiente de memória**
- **Monitoramento de performance**

## 🔧 Gestão de Configuração

### Configuração de Ambiente

```
envs/
├── .env.dev         # Ambiente de desenvolvimento
├── .env.test        # Ambiente de testes
└── .env.prod        # Ambiente de produção (futuro)
```

**Exemplo .env.dev**:

```bash
NODE_ENV=development
PORT=3000

# Database
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=pingos_dev
DB_LOGGING=true

# JWT
JWT_SECRET=dev-secret-change-me
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=dev-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=noreply@pingos.com
EMAIL_PASSWORD=app-password
EMAIL_FROM="Pingos <noreply@pingos.com>"

# Frontend
FRONTEND_URL=http://localhost:3001
```

## 🎯 Estrutura de Diretórios Completa

```
pingos/
├── backend/
│   ├── src/
│   │   ├── core/                    # Domain + Application + Infra
│   │   │   ├── user/
│   │   │   │   ├── domain/
│   │   │   │   ├── application/
│   │   │   │   └── infra/
│   │   │   ├── group/
│   │   │   ├── expense/
│   │   │   ├── category/
│   │   │   ├── payment/
│   │   │   └── shared/
│   │   │
│   │   ├── nest-modules/            # Presentation Layer
│   │   │   ├── auth-module/
│   │   │   ├── users-module/
│   │   │   ├── groups-module/
│   │   │   ├── expenses-module/
│   │   │   ├── categories-module/
│   │   │   ├── database-module/
│   │   │   └── shared-module/
│   │   │
│   │   ├── config/                  # Configurações
│   │   └── main.ts                  # Entry point
│   │
│   ├── test/
│   │   ├── e2e/
│   │   └── jest-setup.ts
│   │
│   ├── envs/
│   ├── docker-compose.dev.yaml
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── app/                     # Next.js App Router
│   │   ├── components/
│   │   ├── services/
│   │   └── lib/
│   ├── public/
│   └── package.json
│
└── claudedocs/
    └── mvp/
        ├── ARCHITECTURE.md          # Este arquivo
        ├── DOMAIN.md
        ├── API.md
        └── DEVELOPMENT.md
```

## 📚 Documentação Relacionada

- [Modelos de Domínio](./DOMAIN.md)
- [Documentação da API](./API.md)
- [Guia de Desenvolvimento](./DEVELOPMENT.md)

---

*Baseado nos princípios de Clean Architecture e Domain-Driven Design*
