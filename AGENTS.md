# AGENTS.md

This file guides AI coding agents working in this repository. It summarizes architecture, conventions, and do/don't rules. Its scope applies to the entire repo.

## Project Overview

Pingos is a NestJS backend using Clean Architecture and DDD. The codebase separates domain/application/infra from NestJS presentation. There are modular entity packages (categories, cast-members, genres, videos) plus cross-cutting modules (config, database, events, auth, rabbitmq).

## Architecture Rules

- Domain layer (`src/core/*/domain`): pure business logic; no NestJS, no Sequelize.
- Application layer (`src/core/*/application`): use cases orchestrating domain; no NestJS.
- Infrastructure layer (`src/core/*/infra`): DB models/adapters (Sequelize), external services.
- Presentation layer (`src/nest-modules`): NestJS controllers, DTOs, presenters, DI wiring.
- Keep boundaries strict: do not import NestJS into core; depend on interfaces in domain, implement in infra.

### Repository pattern

- Interface in `domain` → implementation in `infra/db/sequelize` → model in the same folder.
- Value objects live in `src/core/shared/domain/value-objects/`.
- Domain events via EventEmitter2; emit from aggregates/use cases, handle in event handlers.

### Module conventions

- Each Nest module provides `providers` grouping repositories and use-cases in `<entity>.providers.ts`.
- Controllers validate DTOs (`class-validator`), call use cases, transform output via presenters.
- Presenters in `<entity>.presenter.ts` map domain entities to API responses.

## Development

Commands (run from repo root):

- Start dev: `npm run start:dev`
- Start prod: `npm run start:prod`
- Debug: `npm run start:debug`
- Build: `npm run build`
- Lint: `npm run lint`
- Format: `npm run format`

### Testing

- Unit: `npm test` (watch: `npm run test:watch`, coverage: `npm run test:cov`)
- E2E: `npm run test:e2e` (watch: `npm run test:e2e:watch`)
- Naming: unit `*.spec.ts`; integration `*.int-spec.ts`; e2e in `test/**` with `*.e2e-spec.ts`.

### Database migrations (Umzug + Sequelize)

- Dev (TS): `npm run migrate:ts`
- Prod (JS): `npm run migrate:js`
- Files: `src/core/shared/infra/db/sequelize/migrations/`

### RabbitMQ consumers

- Dev: `npm run rabbitmq:consumers:dev`
- Prod: `npm run rabbitmq:consumers:prod`
- Entry point: `src/cmd/rabbitmq.ts`

## Configuration

- Copy `.env.example` → `.env`.
- Required: `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`.
- Common optional: `TWILIO_*`, `WHATSAPP_API_*`, `REDIS_*`, `SENTRY_DSN`, `SWAGGER_ENABLED`.
- Defaults: port 3000; Postgres 15+ on localhost:5432; Swagger at `/api/docs` when enabled.

### Docker helpers

- Start DB only: `docker-compose -f docker-compose.dev.yaml up -d db`
- Start full stack: `docker-compose -f docker-compose.dev.yaml up -d`
- Stop: `docker-compose -f docker-compose.dev.yaml down`

## How to Add/Change Features

1) Domain/application first

- Add/modify entities/VOs/repos in `core/*/domain`.
- Implement use cases in `core/*/application/use-cases/<action>`.

2) Infra

- Implement repo in `core/*/infra/db/sequelize` and add models/migrations as needed.

3) Presentation

- Wire providers in `<entity>.providers.ts`.
- Add/adjust controller + DTOs in `nest-modules/<entity>-module`.
- Update presenter for output shape.

4) Tests

- Unit tests co-located with code; e2e under `test/`.
- Prefer mocking at application boundaries; keep domain tests free of framework dependencies.

## Code Quality & Workflow

- Follow Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
- Before opening PRs: run `npm run lint`, `npm test`, `npm run build`.
- Maintain boundary purity and keep modules consistent with existing patterns.

## zord-project Navigation (when requested)

This workspace references an external ops/playbook repo:

- Path from here: `../../coreto/zord-project`
- Commands live in: `../../coreto/zord-project/comandos/`
- Discover: `ls -la ../../coreto/zord-project/comandos`
- Search: `rg -n "<termo>" ../../coreto/zord-project/comandos`
- Read: `cat ../../coreto/zord-project/comandos/<arquivo>.md`

Interpret requests like “execute a command inside comandos” as: locate and follow the instructions in the corresponding file under that path.

## Notes for Agents

- Use this AGENTS.md as the authoritative guide; CLAUDE.md is a fuller reference describing the same architecture and workflows.
- Do not introduce cross-layer dependencies (e.g., controllers importing domain entities directly is fine; domain importing NestJS is not).
- Keep changes minimal and focused; match file structure and naming.
- Prefer `rg` for search; read large files in ≤250 line chunks.
- If adding migrations, ensure both TS (dev) and compiled JS (prod) paths are handled by scripts.

## Reference

This guide distills and aligns with the repository’s `CLAUDE.md` contents for use by AI coding agents.
