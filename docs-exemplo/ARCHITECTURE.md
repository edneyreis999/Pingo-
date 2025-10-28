# 🏗️ FC3 Video Catalog - System Architecture

## Overview

The FC3 Video Catalog is a comprehensive video management system built with **Domain-Driven Design (DDD)** principles, implementing a **Clean Architecture** pattern with clear separation between domain logic and infrastructure concerns.

## 🎯 System Boundaries

```
┌─────────────────────────────────────────────┐
│             External Systems               │
│  ┌─────────┐ ┌──────────┐ ┌─────────────┐  │
│  │Frontend │ │Keycloak  │ │Video Encoder│  │
│  │   SPA   │ │   Auth   │ │   Service   │  │
│  └─────────┘ └──────────┘ └─────────────┘  │
└─────────────────────────────────────────────┘
              │        │        │
              ▼        ▼        ▼
┌─────────────────────────────────────────────┐
│        Backend: Admin Catalog Videos       │
│                                             │
│  ┌─────────────────────────────────────┐   │
│  │          Presentation Layer         │   │
│  │     (NestJS Controllers & DTOs)     │   │
│  └─────────────────────────────────────┘   │
│                    │                       │
│  ┌─────────────────────────────────────┐   │
│  │          Application Layer          │   │
│  │         (Use Cases & Events)        │   │
│  └─────────────────────────────────────┘   │
│                    │                       │
│  ┌─────────────────────────────────────┐   │
│  │           Domain Layer              │   │
│  │      (Entities & Value Objects)     │   │
│  └─────────────────────────────────────┘   │
│                    │                       │
│  ┌─────────────────────────────────────┐   │
│  │        Infrastructure Layer         │   │
│  │  (Database, Storage, Message Queue) │   │
│  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

## 📦 Domain Architecture

### Core Domains (Bounded Contexts)

#### 1. **Video Management**

- **Aggregate**: `Video`
- **Responsibilities**: Video lifecycle, metadata, media attachments
- **Value Objects**: `Rating`, `Banner`, `Thumbnail`, `VideoMedia`, `Trailer`
- **Events**: `VideoCreatedEvent`, `VideoAudioMediaReplaced`

#### 2. **Category Management**

- **Aggregate**: `Category`
- **Responsibilities**: Video categorization, hierarchical organization
- **Use Cases**: Create, Update, Delete, List categories

#### 3. **Genre Management**

- **Aggregate**: `Genre`
- **Responsibilities**: Genre classification, category associations
- **Use Cases**: Genre CRUD operations with category relationships

#### 4. **Cast Member Management**

- **Aggregate**: `CastMember`
- **Responsibilities**: Actor/Director information management
- **Use Cases**: Cast member CRUD operations

## 🔧 Technical Stack

### Framework & Language

- **Backend**: NestJS with TypeScript
- **Architecture**: Clean Architecture + DDD
- **Design Patterns**: CQRS, Event-Driven, Repository Pattern

### Infrastructure

- **Database**: MySQL with Sequelize ORM
- **Message Queue**: RabbitMQ for async video processing
- **Storage**: Google Cloud Storage for media files
- **Authentication**: Keycloak integration
- **Testing**: Jest for unit/integration/e2e tests

### Key Dependencies

```json
{
  "@nestjs/core": "^10.0.0",
  "@nestjs/sequelize": "^10.0.0",
  "@golevelup/nestjs-rabbitmq": "^4.1.0",
  "@google-cloud/storage": "^7.7.0",
  "@nestjs/jwt": "^10.2.0",
  "sequelize-typescript": "^2.1.5"
}
```

## 🏛️ Layer Responsibilities

### 1. Domain Layer (`src/core/*/domain/`)

**Purpose**: Business rules and domain logic

- **Entities/Aggregates**: Core business objects
- **Value Objects**: Immutable domain concepts
- **Domain Events**: Business events for async processing
- **Domain Services**: Complex business operations

### 2. Application Layer (`src/core/*/application/`)

**Purpose**: Use case orchestration

- **Use Cases**: Application-specific business rules
- **Input/Output DTOs**: Data transfer objects
- **Validators**: Cross-entity validation logic
- **Event Handlers**: Domain event processing

### 3. Infrastructure Layer (`src/core/*/infra/`)

**Purpose**: External system integration

- **Repositories**: Data persistence implementation
- **Models**: ORM entity models
- **Migrations**: Database schema evolution

### 4. Presentation Layer (`src/nest-modules/`)

**Purpose**: HTTP API and external interfaces

- **Controllers**: REST endpoint handlers
- **DTOs**: Request/response data structures
- **Guards**: Authentication and authorization
- **Interceptors**: Cross-cutting concerns

## 🔄 Data Flow Patterns

### Command Flow (Write Operations)

```
HTTP Request → Controller → DTO Validation → Use Case → Domain Logic → Repository → Database
                                ↓
                            Event Emission → RabbitMQ → External Services
```

### Query Flow (Read Operations)

```
HTTP Request → Controller → Use Case → Repository → Database → Response DTO → HTTP Response
```

### Event Processing Flow

```
Domain Event → Event Emitter → RabbitMQ Publisher → Queue → Consumer → External Service
```

## 🚀 Deployment Architecture

### Development Environment

- **Docker Compose**: Multi-container orchestration
- **Services**: App, MySQL, RabbitMQ, Keycloak
- **Volumes**: Persistent data storage
- **Networks**: Service communication

### Production Considerations

- **Container Registry**: Docker image storage
- **Load Balancing**: Horizontal scaling support
- **Monitoring**: Health checks and metrics
- **CI/CD**: GitHub Actions automation

## 🔐 Security Architecture

### Authentication Flow

```
Client → Keycloak → JWT Token → NestJS Guards → Protected Resources
```

### Authorization Patterns

- **Role-Based Access Control (RBAC)**
- **Resource-level permissions**
- **JWT token validation**

## 📊 Performance Considerations

### Database Optimization

- **Indexing**: Optimized queries for video search
- **Connection Pooling**: Efficient database connections
- **Migrations**: Schema versioning and evolution

### Caching Strategy

- **Application-level caching** for frequently accessed data
- **CDN integration** for media file delivery

### Async Processing

- **RabbitMQ queues** for video encoding
- **Event-driven architecture** for decoupling

## 🧪 Testing Strategy

### Test Pyramid

- **Unit Tests**: Domain logic and use cases
- **Integration Tests**: Database and repository layers
- **E2E Tests**: Complete API workflow testing

### Test Organization

```
test/
├── e2e/              # End-to-end API tests
└── src/core/         # Unit and integration tests
    ├── category/
    ├── genre/
    ├── cast-member/
    └── video/
```

## 📈 Scalability Patterns

### Horizontal Scaling

- **Stateless application design**
- **Database connection pooling**
- **Queue-based async processing**

### Vertical Scaling

- **Optimized query patterns**
- **Efficient memory usage**
- **Performance monitoring**

## 🔧 Configuration Management

### Environment Configuration

```
envs/
├── .env.dev         # Development environment
├── .env.test        # Testing environment
└── .env.prod        # Production environment
```

### Feature Flags

- **Environment-based configuration**
- **Runtime feature toggles**
- **A/B testing support**

## 📚 Related Documentation

- [API Documentation](./API.md)
- [Domain Models](./DOMAIN.md)
- [Development Setup](./DEVELOPMENT.md)
- [Deployment Guide](./DEPLOYMENT.md)
