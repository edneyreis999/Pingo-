# 🛠️ FC3 Video Catalog - Development Guide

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

## 🚀 Quick Start

### 1. Clone Repository
```bash
git clone <repository-url>
cd FC3-admin-catalogo-de-videos-typescript
```

### 2. Environment Setup
```bash
# Copy environment files
cp envs/.env.dev.example envs/.env.dev
cp envs/.env.test.example envs/.env.test

# Generate RSA keys for JWT
node create-rsa.js
```

### 3. Start Development Environment
```bash
# Start all services with Docker Compose
docker-compose -f docker-compose.dev.yaml up -d

# Install dependencies
npm install

# Run database migrations
npm run migrate:ts

# Start development server
npm run start:dev
```

### 4. Verify Installation
```bash
# Check API health
curl http://localhost:3000/health

# Run tests
npm test

# Check available endpoints
curl http://localhost:3000/categories
```

## 🐳 Docker Development Environment

### Services Overview

| Service | Port | Description |
|---------|------|-------------|
| App | 3000 | NestJS Application |
| MySQL | 3306 | Primary Database |
| RabbitMQ | 5672, 15672 | Message Queue & Management UI |
| Keycloak | 8080 | Authentication Service |

### Docker Compose Files

#### Development (`docker-compose.dev.yaml`)
```yaml
services:
  app:
    build: .
    ports: ["3000:3000"]
    volumes: ["./src:/app/src"]
    environment: ["NODE_ENV=development"]
    depends_on: [db, rabbitmq]

  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: catalog_videos
    ports: ["3306:3306"]

  rabbitmq:
    image: rabbitmq:3-management
    ports: ["5672:5672", "15672:15672"]
```

#### Testing (`docker-compose.ci.yaml`)
```yaml
services:
  app:
    build: .
    environment: ["NODE_ENV=test"]
    command: ["npm", "run", "test:e2e"]
```

### Container Management
```bash
# Start services
docker-compose -f docker-compose.dev.yaml up -d

# View logs
docker-compose -f docker-compose.dev.yaml logs -f app

# Stop services
docker-compose -f docker-compose.dev.yaml down

# Rebuild containers
docker-compose -f docker-compose.dev.yaml up --build
```

## 📊 Database Management

### Migrations

#### Creating Migrations
```bash
# Create new migration
npm run migrate:ts create-new-table

# Migration file structure
src/core/*/infra/db/sequelize/migrations/
└── YYYY.MM.DD.THH.mm.ss.migration-name.ts
```

#### Running Migrations
```bash
# Development
npm run migrate:ts

# Production
npm run migrate:js

# Check migration status
npm run migrate:ts status
```

#### Example Migration
```typescript
// src/core/video/infra/db/sequelize/migrations/2024.01.01T00.00.00.create-videos-table.ts
import { MigrationFn } from 'umzug';
import { Sequelize, DataTypes } from 'sequelize';

export const up: MigrationFn<Sequelize> = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().createTable('videos', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    // ... other fields
    created_at: {
      type: DataTypes.DATE(3),
      allowNull: false,
    },
  });
};

export const down: MigrationFn<Sequelize> = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().dropTable('videos');
};
```

### Database Configuration

#### Environment Variables
```bash
# .env.dev
DB_VENDOR=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=password
DB_DATABASE=catalog_videos
DB_LOGGING=true
DB_AUTO_LOAD_MODELS=true
```

#### Connection Settings
```typescript
// src/nest-modules/database-module/database.module.ts
@Module({
  imports: [
    SequelizeModule.forRoot({
      dialect: 'mysql',
      host: process.env.DB_HOST,
      port: +process.env.DB_PORT,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      logging: process.env.DB_LOGGING === 'true',
      autoLoadModels: process.env.DB_AUTO_LOAD_MODELS === 'true',
    }),
  ],
})
export class DatabaseModule {}
```

## 🧪 Testing Strategy

### Test Structure
```
test/
├── e2e/                    # End-to-end tests
│   ├── categories.e2e-spec.ts
│   ├── genres.e2e-spec.ts
│   └── videos.e2e-spec.ts
└── src/
    └── core/               # Unit & integration tests
        ├── category/
        ├── genre/
        ├── cast-member/
        └── video/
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
npm test category.entity.spec
```

#### Integration Tests
```bash
# Database integration tests
npm test -- --testNamePattern="integration"

# Repository tests
npm test -- src/core/video/infra/db
```

#### End-to-End Tests
```bash
# Run e2e tests
npm run test:e2e

# Watch e2e tests
npm run test:e2e:watch

# Specific e2e test
npm run test:e2e -- --testNamePattern="videos"
```

### Test Configuration

#### Jest Configuration (`jest.config.ts`)
```typescript
export default {
  displayName: 'unit tests',
  testMatch: ['**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/*.d.ts',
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
};
```

#### E2E Configuration (`test/jest-e2e.config.ts`)
```typescript
export default {
  displayName: 'e2e tests',
  testMatch: ['**/*.e2e-spec.ts'],
  setupFilesAfterEnv: ['<rootDir>/test/e2e-setup.ts'],
};
```

### Test Patterns

#### Unit Test Example
```typescript
// src/core/video/domain/__tests__/video.entity.spec.ts
describe('Video Entity', () => {
  describe('create', () => {
    it('should create a video with valid data', () => {
      const video = Video.create({
        title: 'Test Video',
        description: 'Test Description',
        year_launched: 2024,
        duration: 120,
        rating: Rating.create('L').ok,
        is_opened: true,
        categories_id: new Map(),
        genres_id: new Map(),
        cast_members_id: new Map(),
      });

      expect(video.title).toBe('Test Video');
      expect(video.is_published).toBe(false);
    });

    it('should fail with invalid rating', () => {
      expect(() => Video.create({
        // ... other props
        rating: Rating.create('INVALID').ok,
      })).toThrow();
    });
  });
});
```

#### Integration Test Example
```typescript
// src/core/video/infra/db/sequelize/__tests__/video.repository.int-spec.ts
describe('VideoSequelizeRepository Integration', () => {
  let repository: VideoSequelizeRepository;

  beforeEach(async () => {
    await setupTestDatabase();
    repository = new VideoSequelizeRepository();
  });

  it('should persist video entity', async () => {
    const video = VideoFakeBuilder.aVideo().build();

    await repository.insert(video);

    const foundVideo = await repository.findById(video.video_id);
    expect(foundVideo.title).toBe(video.title);
  });
});
```

#### E2E Test Example
```typescript
// test/e2e/videos.e2e-spec.ts
describe('Videos E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  it('POST /videos', async () => {
    const category = await createTestCategory();

    const response = await request(app.getHttpServer())
      .post('/videos')
      .send({
        title: 'Test Video',
        description: 'Test Description',
        year_launched: 2024,
        duration: 120,
        rating: 'L',
        is_opened: true,
        categories_id: [category.id],
        genres_id: [],
        cast_members_id: [],
      })
      .expect(201);

    expect(response.body.title).toBe('Test Video');
  });
});
```

## 🔧 Code Quality Tools

### ESLint Configuration
```json
{
  "extends": [
    "@nestjs",
    "prettier"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "prefer-const": "error"
  }
}
```

### Prettier Configuration
```json
{
  "semi": true,
  "trailingComma": "all",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2
}
```

### Running Quality Checks
```bash
# Lint code
npm run lint

# Format code
npm run format

# Type checking
npx tsc --noEmit

# All quality checks
npm run lint && npm run format && npx tsc --noEmit
```

## 🚀 Build & Deployment

### Building for Production
```bash
# Build application
npm run build

# Start production server
npm run start:prod

# Build Docker image
docker build -t video-catalog .
```

### Environment Configuration

#### Development (`.env.dev`)
```bash
NODE_ENV=development
PORT=3000
DB_LOGGING=true
JWT_SECRET=dev-secret
GOOGLE_CLOUD_CREDENTIALS_PATH=./service-account.json
```

#### Production (`.env.prod`)
```bash
NODE_ENV=production
PORT=3000
DB_LOGGING=false
JWT_SECRET=${JWT_SECRET}
GOOGLE_CLOUD_CREDENTIALS_PATH=${GOOGLE_CLOUD_CREDENTIALS_PATH}
```

### Health Checks
```typescript
// src/health/health.controller.ts
@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
    };
  }
}
```

## 🔍 Debugging

### VS Code Debug Configuration
```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug NestJS",
  "program": "${workspaceFolder}/src/main.ts",
  "outFiles": ["${workspaceFolder}/dist/**/*.js"],
  "runtimeArgs": ["-r", "ts-node/register", "-r", "tsconfig-paths/register"],
  "envFile": "${workspaceFolder}/envs/.env.dev"
}
```

### Debugging Tests
```bash
# Debug specific test
npm run test:debug -- --testNamePattern="video creation"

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
    logger: process.env.NODE_ENV === 'production'
      ? ['error', 'warn']
      : ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  logger.log(`Application listening on port ${process.env.PORT || 3000}`);
}
```

## 📋 Development Workflow

### Git Workflow
```bash
# Feature development
git checkout -b feature/video-upload
git add .
git commit -m "feat: implement video upload functionality"
git push origin feature/video-upload

# Create pull request
# Run CI checks
# Merge to main
```

### Code Review Checklist
- [ ] Tests pass (unit, integration, e2e)
- [ ] Code coverage maintained
- [ ] ESLint/Prettier rules followed
- [ ] TypeScript compilation successful
- [ ] Domain models follow DDD principles
- [ ] API documentation updated
- [ ] Migration scripts included if needed

### Release Process
1. **Version Bump**: Update package.json version
2. **Changelog**: Update CHANGELOG.md
3. **Tag Release**: Create git tag
4. **Build**: Create production build
5. **Deploy**: Deploy to environment
6. **Monitor**: Check health and metrics

## 🧰 Useful Commands

### Development Commands
```bash
# Start development with debug
npm run start:debug

# Generate JWT token
node generate-token.js

# Reset database
npm run migrate:ts down && npm run migrate:ts

# Run specific test suite
npm test -- src/core/video

# Check bundle size
npm run build && du -sh dist/
```

### Database Commands
```bash
# Connect to database
mysql -h localhost -u root -p catalog_videos

# Backup database
mysqldump -h localhost -u root -p catalog_videos > backup.sql

# Restore database
mysql -h localhost -u root -p catalog_videos < backup.sql
```

### RabbitMQ Commands
```bash
# Access management UI
open http://localhost:15672
# Default credentials: guest/guest

# Check queue status
curl -u guest:guest http://localhost:15672/api/queues

# Purge queues
curl -u guest:guest -X DELETE http://localhost:15672/api/queues/%2F/video.new/contents
```

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Sequelize Documentation](https://sequelize.org/)
- [RabbitMQ Documentation](https://www.rabbitmq.com/documentation.html)
- [Jest Testing Framework](https://jestjs.io/docs/getting-started)
- [Domain-Driven Design](https://domainlanguage.com/ddd/)

## 🆘 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check MySQL container
docker-compose logs db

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

### Getting Help

1. **Documentation**: Check this guide and related docs
2. **Issues**: Search existing GitHub issues
3. **Community**: Join project Discord/Slack
4. **Support**: Contact maintainers