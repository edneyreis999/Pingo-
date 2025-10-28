# 🛠️ Pingos MVP - Development Guide

## Prerequisites

- **Node.js**: v18+ (LTS recommended)
- **Docker**: v20+ with Docker Compose
- **Git**: Latest version
- **IDE**: VS Code with recommended extensions

### Recommended VS Code Extensions

```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "ms-vscode.vscode-jest",
    "humao.rest-client",
    "ms-vscode-remote.remote-containers"
  ]
}
```

---

## 🚀 Quick Start

### 1. Clone Repository

```bash
git clone <repository-url>
cd pingos
```

### 2. Environment Setup

```bash
# Backend
cd backend
cp envs/.env.dev.example envs/.env.dev

# Editar envs/.env.dev com suas configurações
```

### 3. Start Development Environment

```bash
# Iniciar banco de dados com Docker
docker-compose -f docker-compose.dev.yaml up -d

# Aguardar PostgreSQL inicializar (cerca de 10 segundos)

# Instalar dependências
npm install

# Rodar migrações
npm run migrate:ts

# Iniciar servidor de desenvolvimento
npm run start:dev
```

### 4. Start Frontend (Nova aba do terminal)

```bash
cd ../frontend
npm install
npm run dev
```

### 5. Verify Installation

```bash
# Check backend
curl http://localhost:3000/health

# Check database
docker-compose ps

# Run tests
cd backend && npm test
```

**URLs:**

- Backend API: <http://localhost:3000>
- Frontend: <http://localhost:3001>
- PostgreSQL: localhost:5432

---

## 🐳 Docker Development Environment

### Services Overview

| Service | Port | Description |
|---------|------|-------------|
| app | 3000 | NestJS Backend |
| db | 5432 | PostgreSQL 15 |
| frontend | 3001 | Next.js Frontend |

### Docker Compose Configuration

**docker-compose.dev.yaml:**

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    container_name: pingos-db-dev
    environment:
      POSTGRES_DB: ${DB_DATABASE:-pingos_dev}
      POSTGRES_USER: ${DB_USERNAME:-postgres}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-postgres}
    ports:
      - "${DB_PORT:-5432}:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  app:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    container_name: pingos-app-dev
    ports:
      - "3000:3000"
    volumes:
      - ./backend/src:/app/src
      - ./backend/envs:/app/envs
    environment:
      NODE_ENV: development
    depends_on:
      db:
        condition: service_healthy
    command: npm run start:dev

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    container_name: pingos-frontend-dev
    ports:
      - "3001:3000"
    volumes:
      - ./frontend/src:/app/src
      - ./frontend/public:/app/public
    environment:
      NODE_ENV: development
      NEXT_PUBLIC_API_URL: http://localhost:3000/api
    depends_on:
      - app
    command: npm run dev

volumes:
  postgres-data:
```

### Container Management

```bash
# Iniciar todos os serviços
docker-compose -f docker-compose.dev.yaml up -d

# Ver logs
docker-compose -f docker-compose.dev.yaml logs -f app

# Parar serviços
docker-compose -f docker-compose.dev.yaml down

# Rebuild containers
docker-compose -f docker-compose.dev.yaml up --build

# Remover volumes (CUIDADO: deleta dados)
docker-compose -f docker-compose.dev.yaml down -v
```

---

## 📊 Database Management

### Database Configuration

**envs/.env.dev:**

```bash
# Database
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=pingos_dev
DB_LOGGING=true
```

### Sequelize Setup

**src/nest-modules/database-module/database.module.ts:**

```typescript
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    SequelizeModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        dialect: 'postgres',
        host: config.get('DB_HOST'),
        port: config.get('DB_PORT'),
        username: config.get('DB_USERNAME'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_DATABASE'),
        logging: config.get('DB_LOGGING') === 'true' ? console.log : false,
        autoLoadModels: true,
        synchronize: false, // NUNCA true em produção
      }),
    }),
  ],
})
export class DatabaseModule {}
```

### Migrations

#### Creating Migrations

```bash
# Criar nova migration
npm run migrate:ts create users-table

# Arquivo será criado em:
# src/core/user/infra/db/sequelize/migrations/YYYY.MM.DD.THH.mm.ss.create-users-table.ts
```

#### Migration Structure

```typescript
// src/core/user/infra/db/sequelize/migrations/2024.01.15T10.00.00.create-users-table.ts
import { MigrationFn } from 'umzug';
import { Sequelize, DataTypes } from 'sequelize';

export const up: MigrationFn<Sequelize> = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().createTable('users', {
    user_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    is_email_verified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    email_verification_token: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    email_verification_expires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    password_reset_token: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    password_reset_expires: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE(3),
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE(3),
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  // Criar índices
  await sequelize.getQueryInterface().addIndex('users', ['email'], {
    unique: true,
    name: 'users_email_unique',
  });
};

export const down: MigrationFn<Sequelize> = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().dropTable('users');
};
```

#### Running Migrations

```bash
# Development (TypeScript)
npm run migrate:ts

# Production (JavaScript compilado)
npm run migrate:js

# Check migration status
npm run migrate:ts status

# Rollback última migration
npm run migrate:ts down

# Rollback todas migrations
npm run migrate:ts down --to 0
```

### Sequelize Models

**Example Model:**

```typescript
// src/core/user/infra/db/sequelize/user.model.ts
import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class UserModel extends Model {
  @Column({
    type: DataType.UUID,
    primaryKey: true,
    defaultValue: DataType.UUIDV4,
  })
  user_id: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: false,
  })
  name: string;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
    unique: true,
  })
  email: string;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
  })
  password: string;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })
  is_email_verified: boolean;

  @Column({
    type: DataType.STRING(255),
    allowNull: true,
  })
  email_verification_token?: string;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  email_verification_expires?: Date;
}
```

### Database Commands

```bash
# Conectar ao banco via Docker
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev

# Backup do banco
docker exec pingos-db-dev pg_dump -U postgres pingos_dev > backup.sql

# Restore do banco
docker exec -i pingos-db-dev psql -U postgres pingos_dev < backup.sql

# Ver tabelas
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev -c '\dt'
```

---

## 🧪 Testing Strategy

### Test Structure

```
backend/
├── test/
│   ├── e2e/                    # End-to-end tests
│   │   ├── auth.e2e-spec.ts
│   │   ├── groups.e2e-spec.ts
│   │   └── expenses.e2e-spec.ts
│   └── jest-setup.ts
└── src/
    └── core/                   # Unit & integration tests
        ├── user/
        │   ├── domain/
        │   │   └── __tests__/
        │   │       └── user.aggregate.spec.ts
        │   ├── application/
        │   │   └── use-cases/
        │   │       └── register-user/
        │   │           └── register-user.use-case.spec.ts
        │   └── infra/
        │       └── db/
        │           └── sequelize/
        │               └── __tests__/
        │                   └── user.repository.int-spec.ts
        ├── group/
        ├── expense/
        └── category/
```

### Running Tests

#### Unit Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov

# Specific test file
npm test user.aggregate.spec

# Specific test pattern
npm test -- --testNamePattern="should create user with valid data"
```

#### Integration Tests

```bash
# Database integration tests
npm test -- --testNamePattern="integration"

# Repository tests
npm test -- src/core/user/infra/db
```

#### End-to-End Tests

```bash
# Run e2e tests
npm run test:e2e

# Watch e2e tests
npm run test:e2e:watch

# Specific e2e test
npm run test:e2e -- --testNamePattern="auth"
```

### Test Configuration

**jest.config.ts (Unit Tests):**

```typescript
export default {
  displayName: 'unit tests',
  testMatch: ['**/?(*.)+(spec|test).ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '.int-spec.ts', '.e2e-spec.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/*.int-spec.ts',
    '!src/**/*.d.ts',
    '!src/main.ts',
  ],
  coverageThreshold: {
    global: {
      statements: 80,
      branches: 80,
      functions: 80,
      lines: 80,
    },
  },
  setupFilesAfterEnv: ['<rootDir>/test/jest-setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
```

**test/jest-e2e.config.ts (E2E Tests):**

```typescript
export default {
  displayName: 'e2e tests',
  testMatch: ['**/*.e2e-spec.ts'],
  setupFilesAfterEnv: ['<rootDir>/test/e2e-setup.ts'],
  testTimeout: 30000,
};
```

### Test Patterns

#### Unit Test Example

```typescript
// src/core/user/domain/__tests__/user.aggregate.spec.ts
import { User } from '../user.aggregate';
import { Email } from '../email.vo';
import { Password } from '../password.vo';

describe('User Aggregate', () => {
  describe('create', () => {
    it('should create a user with valid data', () => {
      const user = User.create({
        name: 'João Silva',
        email: Email.create('joao@example.com').ok,
        password: Password.create('Senha@123').ok,
      });

      expect(user.name).toBe('João Silva');
      expect(user.is_email_verified).toBe(false);
      expect(user.email_verification_token).toBeDefined();
    });

    it('should fail with invalid email', () => {
      expect(() =>
        User.create({
          name: 'João Silva',
          email: Email.create('invalid-email').ok,
          password: Password.create('Senha@123').ok,
        })
      ).toThrow('Invalid email format');
    });
  });
});
```

#### Integration Test Example

```typescript
// src/core/user/infra/db/sequelize/__tests__/user.repository.int-spec.ts
import { UserSequelizeRepository } from '../user.repository';
import { UserModel } from '../user.model';
import { User } from '../../../domain/user.aggregate';

describe('UserSequelizeRepository Integration', () => {
  let repository: UserSequelizeRepository;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await UserModel.truncate();
    repository = new UserSequelizeRepository(UserModel);
  });

  it('should persist user entity', async () => {
    const user = User.create({
      name: 'João Silva',
      email: Email.create('joao@example.com').ok,
      password: Password.create('Senha@123').ok,
    });

    await repository.insert(user);

    const foundUser = await repository.findById(user.user_id);
    expect(foundUser).toBeDefined();
    expect(foundUser.name).toBe('João Silva');
  });

  it('should throw error on duplicate email', async () => {
    const user1 = User.create({
      name: 'João Silva',
      email: Email.create('joao@example.com').ok,
      password: Password.create('Senha@123').ok,
    });

    await repository.insert(user1);

    const user2 = User.create({
      name: 'Maria Silva',
      email: Email.create('joao@example.com').ok,
      password: Password.create('Senha@456').ok,
    });

    await expect(repository.insert(user2)).rejects.toThrow();
  });
});
```

#### E2E Test Example

```typescript
// test/e2e/auth.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';

describe('Authentication E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('should register new user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'João Silva',
          email: 'joao@example.com',
          password: 'Senha@123',
        })
        .expect(201);

      expect(response.body.data.user_id).toBeDefined();
      expect(response.body.data.email).toBe('joao@example.com');
      expect(response.body.data.is_email_verified).toBe(false);
    });

    it('should fail with invalid email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'João Silva',
          email: 'invalid-email',
          password: 'Senha@123',
        })
        .expect(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      // Setup: criar e verificar usuário
      await registerAndVerifyUser('test@example.com', 'Senha@123');
    });

    it('should login with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Senha@123',
        })
        .expect(200);

      expect(response.body.data.access_token).toBeDefined();
      expect(response.body.data.refresh_token).toBeDefined();
    });
  });
});
```

---

## 🔧 Code Quality Tools

### ESLint Configuration

**.eslintrc.js:**

```javascript
module.exports = {
  extends: ['@nestjs', 'prettier'],
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/explicit-function-return-type': 'warn',
    'prefer-const': 'error',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
  },
};
```

### Prettier Configuration

**.prettierrc:**

```json
{
  "semi": true,
  "trailingComma": "all",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "arrowParens": "always"
}
```

### Running Quality Checks

```bash
# Lint code
npm run lint

# Lint and fix
npm run lint:fix

# Format code
npm run format

# Type checking
npm run type-check

# All quality checks
npm run check
```

**package.json scripts:**

```json
{
  "scripts": {
    "lint": "eslint \"{src,test}/**/*.ts\"",
    "lint:fix": "eslint \"{src,test}/**/*.ts\" --fix",
    "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "type-check": "tsc --noEmit",
    "check": "npm run lint && npm run format && npm run type-check"
  }
}
```

---

## 🚀 Build & Deployment

### Building for Production

```bash
# Build backend
cd backend
npm run build

# Build frontend
cd ../frontend
npm run build

# Start production server
npm run start:prod
```

### Environment Configuration

#### Development (.env.dev)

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
JWT_SECRET=dev-secret-change-me-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=dev-refresh-secret-change-me
JWT_REFRESH_EXPIRES_IN=7d

# Email (Gmail SMTP for development)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM="Pingos <noreply@pingos.com.br>"

# Frontend
FRONTEND_URL=http://localhost:3001

# Logs
LOG_LEVEL=debug
```

#### Production (.env.prod)

```bash
NODE_ENV=production
PORT=3000

# Database
DB_DIALECT=postgres
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_USERNAME=${DB_USERNAME}
DB_PASSWORD=${DB_PASSWORD}
DB_DATABASE=${DB_DATABASE}
DB_LOGGING=false

# JWT (usar secrets seguros)
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
JWT_REFRESH_EXPIRES_IN=7d

# Email (SendGrid ou similar)
EMAIL_HOST=${EMAIL_HOST}
EMAIL_PORT=${EMAIL_PORT}
EMAIL_SECURE=true
EMAIL_USER=${EMAIL_USER}
EMAIL_PASSWORD=${EMAIL_PASSWORD}
EMAIL_FROM="Pingos <noreply@pingos.com.br>"

# Frontend
FRONTEND_URL=${FRONTEND_URL}

# Logs
LOG_LEVEL=info
```

### Health Checks

```typescript
// src/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, SequelizeHealthIndicator } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: SequelizeHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
    ]);
  }
}
```

---

## 🔍 Debugging

### VS Code Debug Configuration

**.vscode/launch.json:**

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug NestJS",
      "program": "${workspaceFolder}/backend/src/main.ts",
      "outFiles": ["${workspaceFolder}/backend/dist/**/*.js"],
      "runtimeArgs": ["-r", "ts-node/register", "-r", "tsconfig-paths/register"],
      "envFile": "${workspaceFolder}/backend/envs/.env.dev",
      "sourceMaps": true,
      "cwd": "${workspaceFolder}/backend"
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Jest Tests",
      "program": "${workspaceFolder}/backend/node_modules/.bin/jest",
      "args": ["--runInBand", "--no-cache"],
      "console": "integratedTerminal",
      "cwd": "${workspaceFolder}/backend"
    }
  ]
}
```

### Debugging Tests

```bash
# Debug specific test
npm run test:debug -- --testNamePattern="user registration"

# Debug with VS Code
# Set breakpoints and use "Debug Jest Tests" configuration
```

### Logging Configuration

```typescript
// src/main.ts
import { Logger } from '@nestjs/common';

const logger = new Logger('Bootstrap');

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger:
      process.env.NODE_ENV === 'production'
        ? ['error', 'warn']
        : ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  logger.log(`Application listening on port ${process.env.PORT || 3000}`);
  logger.log(`Environment: ${process.env.NODE_ENV}`);
}
```

---

## 📋 Development Workflow

### Git Workflow

```bash
# Create feature branch
git checkout -b feature/user-authentication

# Make changes
git add .
git commit -m "feat: implement user registration with email verification"

# Push to remote
git push origin feature/user-authentication

# Create Pull Request on GitHub
```

### Commit Message Convention

```
feat: nova funcionalidade
fix: correção de bug
docs: documentação
style: formatação (não afeta código)
refactor: refatoração
test: adicionar/modificar testes
chore: mudanças em build, deps, etc
```

### Code Review Checklist

- [ ] Tests pass (unit, integration, e2e)
- [ ] Code coverage maintained
- [ ] ESLint/Prettier rules followed
- [ ] TypeScript compilation successful
- [ ] Domain models follow DDD principles
- [ ] API documentation updated
- [ ] Migration scripts included if needed
- [ ] Environment variables documented

---

## 🧰 Useful Commands

### Development Commands

```bash
# Start with debug
npm run start:debug

# Reset database
npm run migrate:ts down --to 0 && npm run migrate:ts

# Run specific test suite
npm test -- src/core/user

# Check bundle size
npm run build && du -sh dist/
```

### Database Commands

```bash
# Connect to database
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev

# List tables
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev -c '\dt'

# Describe table
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev -c '\d users'

# Backup database
docker exec pingos-db-dev pg_dump -U postgres pingos_dev > backup.sql

# Restore database
docker exec -i pingos-db-dev psql -U postgres pingos_dev < backup.sql
```

---

## 🆘 Troubleshooting

### Common Issues

#### Database Connection Issues

```bash
# Check PostgreSQL container
docker-compose logs db

# Restart database
docker-compose restart db

# Reset database
docker-compose down -v && docker-compose up -d
```

#### Port Conflicts

```bash
# Find process using port
lsof -ti:3000

# Kill process
kill -9 $(lsof -ti:3000)
```

#### Node.js Version Issues

```bash
# Check Node.js version
node --version

# Use correct version with nvm
nvm use 18
```

#### Test Failures

```bash
# Clear Jest cache
npm test -- --clearCache

# Update snapshots
npm test -- --updateSnapshot
```

#### Migration Issues

```bash
# Check migration status
npm run migrate:ts status

# Rollback and retry
npm run migrate:ts down
npm run migrate:ts
```

### Getting Help

1. **Documentation**: Check this guide and related docs
2. **Issues**: Search existing GitHub issues
3. **Logs**: Check application and container logs
4. **Community**: Project Discord/Slack

---

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Sequelize Documentation](https://sequelize.org/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Jest Testing Framework](https://jestjs.io/docs/getting-started)
- [Domain-Driven Design](https://domainlanguage.com/ddd/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

*Development guide following Clean Architecture and Domain-Driven Design principles*
