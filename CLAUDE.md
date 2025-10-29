# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Pingos is a NestJS backend application for shared financial management with WhatsApp notifications. The project follows Clean Architecture with Domain-Driven Design (DDD) principles, featuring a modular structure with distinct core domain entities (categories, cast members, genres, videos) and infrastructure layers.

## Architecture

### Layered Structure

The codebase follows a **three-layer Clean Architecture** pattern:

```
src/
├── core/                    # Core business logic (Domain Layer)
│   ├── <entity>/
│   │   ├── domain/         # Entities, aggregates, value objects, repositories (interfaces)
│   │   ├── application/    # Use cases and business logic orchestration
│   │   └── infra/          # Repository implementations, database models
│   └── shared/             # Cross-cutting domain concerns and utilities
│
├── nest-modules/           # NestJS modules (Presentation Layer)
│   ├── <entity>-module/
│   │   ├── <entity>.controller.ts
│   │   ├── <entity>.module.ts
│   │   ├── <entity>.presenter.ts
│   │   ├── <entity>.providers.ts
│   │   └── dto/
│   └── config-module/      # Configuration management
│
└── cmd/                    # Alternative entry points (RabbitMQ consumers)
```

**Key Principles:**

- **Domain Layer (`core/*/domain`)**: Pure business logic, no framework dependencies. Contains entities, aggregates, value objects, and repository interfaces.
- **Application Layer (`core/*/application`)**: Use cases that orchestrate domain logic. No NestJS dependencies here.
- **Infrastructure Layer (`core/*/infra`)**: Repository implementations, Sequelize models, external service adapters.
- **Presentation Layer (`nest-modules`)**: NestJS controllers, DTOs, presenters, and dependency injection configuration.

### Entity Modules

Each entity follows the same pattern:

- **Categories**: Content categorization
- **Cast Members**: Actors, directors, creators
- **Genres**: Content genre classification
- **Videos**: Main video entity with media handling

### Cross-Cutting Modules

- **`shared-module`**: Common utilities, validators, error handling
- **`config-module`**: Environment configuration with Joi validation
- **`database-module`**: Sequelize setup and migrations
- **`event-module`**: Domain event handling with EventEmitter2
- **`use-case-module`**: Use case dependency injection
- **`rabbitmq-module`**: Message queue integration
- **`auth-module`**: JWT authentication

## Development Commands

### Running the Application

```bash
# Development mode with hot reload
npm run start:dev

# Production mode
npm run start:prod

# Debug mode
npm run start:debug
```

### Database Migrations

```bash
# Run TypeScript migrations directly (development)
npm run migrate:ts

# Run compiled JavaScript migrations (production)
npm run migrate:js
```

**Important**: Migrations use Umzug with Sequelize. Migration files are located in `src/core/shared/infra/db/sequelize/migrations/`.

### Testing

```bash
# Run all unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:cov

# Run end-to-end tests
npm run test:e2e

# Run e2e tests in watch mode
npm run test:e2e:watch

# Debug tests
npm run test:debug
```

**Test Organization:**

- Unit tests: Co-located with source files as `*.spec.ts`
- Integration tests: Marked with `*.int-spec.ts` suffix
- E2E tests: Located in `test/` directory with `*.e2e-spec.ts` suffix
- Total test files: ~80 test files

### Code Quality

```bash
# Run ESLint (auto-fix enabled)
npm run lint

# Format code with Prettier
npm run format

# Build the application
npm run build
```

### RabbitMQ Consumers

```bash
# Run RabbitMQ consumers in development
npm run rabbitmq:consumers:dev

# Run RabbitMQ consumers in production
npm run rabbitmq:consumers:prod
```

**Note**: RabbitMQ consumers use an alternative entry point (`src/cmd/rabbitmq.ts`) instead of the main HTTP server.

## Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

**Required:**

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET` / `JWT_REFRESH_SECRET`: Authentication secrets (generate with `openssl rand -base64 32`)

**Optional but important:**

- `TWILIO_*`: SMS gateway for OTP
- `WHATSAPP_API_*`: WhatsApp Business API for notifications
- `REDIS_*`: Caching layer
- `SENTRY_DSN`: Error tracking

**Development defaults:**

- Port: 3000
- Database: PostgreSQL 15+ (localhost:5432)
- Swagger UI: Enabled at `/api/docs` (controlled by `SWAGGER_ENABLED`)

### Docker Development Environment

```bash
# Start PostgreSQL database
docker-compose -f docker-compose.dev.yaml up -d db

# Start full environment (including app)
docker-compose -f docker-compose.dev.yaml up -d

# Stop all services
docker-compose -f docker-compose.dev.yaml down
```

## Domain Patterns

### Use Cases

Use cases in `core/*/application/use-cases/` orchestrate business logic:

```typescript
// Structure: <entity>/application/use-cases/<action>/<action>.use-case.ts
// Example: category/application/use-cases/create-category/create-category.use-case.ts
```

Each use case typically:

1. Receives input DTO
2. Validates business rules
3. Interacts with repository
4. Emits domain events (if applicable)
5. Returns output DTO

### Repositories

Repository interfaces defined in `domain/`, implementations in `infra/db/sequelize/`:

- Interface: `core/*/domain/<entity>.repository.ts`
- Implementation: `core/*/infra/db/sequelize/<entity>-sequelize.repository.ts`
- Model: `core/*/infra/db/sequelize/<entity>.model.ts`

### Value Objects

Shared value objects in `core/shared/domain/value-objects/`:

- `uuid.vo.ts`: UUID value object
- `audio-video-media.vo.ts`: Media file metadata
- `image-media.vo.ts`: Image metadata

### Domain Events

Events handled through EventEmitter2:

- Configure in `event-module`
- Emit from aggregates/use cases
- Handle in dedicated event handlers

## Testing Strategy

### Unit Tests

- Test domain logic in isolation
- Mock repository interfaces
- Co-located with source: `*.spec.ts`

### Integration Tests

- Test use cases with real database (SQLite in-memory)
- Named: `*.int-spec.ts`
- Configure test database in Jest setup

### E2E Tests

- Test full HTTP request flow
- Located in `test/` directory
- Examples in `test/categories/`, `test/cast-members/`, `test/genres/`
- Use `supertest` for HTTP assertions

### Test Configuration

- Main config: `jest.config.ts`
- E2E config: `test/jest-e2e.config.ts`
- Setup file: `test/jest-setup.ts`

## NestJS Module Conventions

### Provider Registration

Each module has a `<entity>.providers.ts` file for dependency injection:

```typescript
// Exports providers array with use cases and repositories
export const REPOSITORIES = { ... };
export const USE_CASES = { ... };
export const PROVIDERS = [...REPOSITORIES, ...USE_CASES];
```

### Controller Patterns

Controllers:

1. Handle HTTP requests/responses
2. Validate DTOs with `class-validator`
3. Call use cases (injected via DI)
4. Transform output using presenters
5. Return standardized API responses

### Presenters

Located in `<entity>.presenter.ts`:

- Transform domain entities to API response format
- Handle serialization concerns
- Keep domain models decoupled from API contract

## Key Dependencies

- **NestJS**: Web framework
- **Sequelize**: ORM with TypeScript support (`sequelize-typescript`)
- **RabbitMQ**: Message queue (`@golevelup/nestjs-rabbitmq`)
- **JWT**: Authentication (`@nestjs/jwt`)
- **EventEmitter2**: Domain events
- **Joi**: Configuration validation
- **Umzug**: Database migrations
- **class-validator/class-transformer**: DTO validation

## Git Workflow

Follow Conventional Commits:

- `feat:` new features
- `fix:` bug fixes
- `docs:` documentation updates
- `test:` test additions/modifications
- `refactor:` code refactoring
- `chore:` maintenance tasks

## Project Context

This appears to be a learning/POC project based on a video catalog microservice architecture (categories, genres, cast members, videos with media processing). The actual README describes "Pingos" as a shared financial management app, suggesting the codebase was adapted or is being repurposed.

**Development Status:**

- Core entity modules implemented (categories, genres, cast-members, videos)
- Authentication module present
- RabbitMQ integration for async processing
- E2E tests implemented for main entities
- Video processing with media upload capabilities

When working on this codebase, maintain the strict separation between domain/application/infrastructure layers and follow the established patterns for new entities or features.

## Navegação no zord-project

Este workspace inclui acesso ao projeto `zord-project`, que contém comandos operacionais e prompts reutilizáveis.

### Estrutura do Workspace

O arquivo `pingos.code-workspace` define três projetos:

1. `.` - Pingos (projeto atual)
2. `../../full-cycle/FC3-admin-catalogo-de-videos-typescript` - Projeto de referência
3. `../../coreto/zord-project` - Comandos e playbooks

### Navegação entre Projetos

**A partir do diretório raiz do Pingos:**

```bash
# Acessar o zord-project
cd ../../coreto/zord-project

# Voltar ao Pingos
cd ../../pocs/pingos
```

### Estrutura do zord-project

Os comandos operacionais e playbooks ficam organizados em:

- `zord-project/comandos/` - Arquivos de comando e instruções operacionais

### Resolução de Comandos

Quando houver instruções para "executar um comando dentro de 'comandos'":

1. Interprete como: navegar até `zord-project` e encontrar/executar o arquivo em `comandos/`
2. Caminho completo: `../../coreto/zord-project/comandos/<arquivo>.md`

### Descoberta Rápida

```bash
# Listar comandos disponíveis (a partir do Pingos)
ls -la ../../coreto/zord-project/comandos

# Buscar por termo específico
rg -n "<termo>" ../../coreto/zord-project/comandos

# Ler um comando específico
cat ../../coreto/zord-project/comandos/<arquivo>.md
```

**Convenção**: Sempre mantenha leituras e execuções de instruções no contexto do `zord-project` quando o pedido mencionar "comandos" ou referenciar playbooks operacionais.
