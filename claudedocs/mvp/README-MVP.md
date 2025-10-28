# 💧 Pingos MVP - Especificação Simplificada

## Mudanças do Projeto Original

### ✅ Simplificações Implementadas

1. **Frontend Web** ao invés de Mobile
   - Next.js 14+ com React 18+
   - Acesso via navegador (desktop/mobile)
   - Deploy mais rápido

2. **Sem WhatsApp Business API**
   - Remove complexidade de integração externa
   - Remove custo de R$ 0,30/notificação
   - Notificações por email apenas

3. **Confirmação por Email** ao invés de SMS
   - Link de ativação na caixa de entrada
   - Sem custo de SMS (R$ 0,10/mensagem)
   - Fluxo: Cadastro → Email → Click no link → Ativado

4. **PostgreSQL Local (Docker)**
   - Banco rodando em container local
   - Desenvolvimento mais rápido
   - Sem dependência de cloud

5. **Clean Architecture + DDD**
   - Seguindo exemplo de `docs-exemplo/`
   - Sequelize ORM ao invés de Prisma
   - Estrutura `src/core/*/domain|application|infra/`

## 🚀 Stack Tecnológico MVP

### Backend

```yaml
Framework: NestJS 10+
Arquitetura: Clean Architecture + DDD
ORM: Sequelize + PostgreSQL
Auth: JWT (15min access + 7 dias refresh)
Email: Nodemailer (Gmail SMTP)
Testing: Jest (unit + integration + e2e)
```

### Frontend

```yaml
Framework: Next.js 14+ (App Router)
UI: Tailwind CSS + shadcn/ui
State: React Query + Context API
Forms: React Hook Form + Zod
Charts: Recharts ou Chart.js
```

### Infraestrutura

```yaml
Database: PostgreSQL 15 (Docker)
Development: Docker Compose
Production: GCP Cloud Run (futuro)
CI/CD: GitHub Actions
```

## 📦 Features do MVP

### Fase 1: Autenticação

- [x] Arquitetura definida
- [ ] Cadastro com email/senha
- [ ] Login com JWT
- [ ] Confirmação de email (link)
- [ ] Recuperação de senha
- [ ] Refresh token

### Fase 2: Grupos

- [ ] Criar grupo
- [ ] Convidar membros (link)
- [ ] Aceitar convite
- [ ] Listar membros
- [ ] Remover membro (ADMIN)

### Fase 3: Despesas

- [ ] Criar despesa pontual
- [ ] Criar despesa recorrente
- [ ] Listar despesas
- [ ] Editar despesa
- [ ] Deletar despesa (soft delete)
- [ ] Confirmar pagamento

### Fase 4: Categorias & Relatórios

- [ ] CRUD de categorias
- [ ] Dashboard com totais
- [ ] Gráfico de pizza (categorias)
- [ ] Gráfico de linhas (tendência)

## 📊 Diferenças do Projeto Original

| Aspecto | Projeto Original | MVP Simplificado |
|---------|------------------|------------------|
| **Frontend** | React Native | Next.js Web |
| **Notificações** | WhatsApp API | Email |
| **Confirmação Cadastro** | SMS OTP | Email Link |
| **Banco de Dados** | Cloud SQL (GCP) | PostgreSQL (Docker local) |
| **ORM** | Prisma | Sequelize |
| **Arquitetura** | Camadas tradicionais | Clean Architecture + DDD |
| **Custo Operacional** | ~R$ 350/mês | ~R$ 0/mês (dev local) |
| **Tempo de Dev** | 18 semanas | 7 semanas |

## 🎯 Benefícios da Simplificação

### Velocidade de Desenvolvimento

- **67% mais rápido**: 7 semanas vs 18 semanas
- **Menos integrações**: Sem WhatsApp, sem SMS
- **Stack familiar**: Web é mais comum que mobile

### Redução de Custos

- **Zero custo de dev**: Tudo local via Docker
- **Sem custo de SMS**: ~R$ 0.10/SMS eliminado
- **Sem custo de WhatsApp**: ~R$ 0.30/msg eliminado

### Menor Complexidade

- **Menos serviços externos**: Apenas email
- **Deploy mais simples**: Web app única
- **Debugging mais fácil**: Browser DevTools

## 🔄 Roadmap Futuro (Pós-MVP)

### Fase 5: Features Avançadas

- [ ] Notificações in-app (WebSockets)
- [ ] Upload de comprovantes
- [ ] Exportação de relatórios (PDF)
- [ ] Divisão de pagamento

### Fase 6: Integrações

- [ ] WhatsApp Business API
- [ ] Geração de QR Code PIX
- [ ] Open Finance

### Fase 7: Mobile

- [ ] App React Native
- [ ] Notificações Push
- [ ] Modo offline

## 📁 Estrutura de Pastas (Backend)

```
backend/
├── src/
│   ├── core/                          # Domain + Application + Infra
│   │   ├── user/
│   │   │   ├── domain/
│   │   │   │   ├── user.aggregate.ts
│   │   │   │   ├── email.vo.ts
│   │   │   │   └── password.vo.ts
│   │   │   ├── application/
│   │   │   │   └── use-cases/
│   │   │   │       ├── register-user/
│   │   │   │       ├── verify-email/
│   │   │   │       └── login-user/
│   │   │   └── infra/
│   │   │       └── db/sequelize/
│   │   │           ├── user.model.ts
│   │   │           ├── user.repository.ts
│   │   │           └── migrations/
│   │   │
│   │   ├── group/
│   │   ├── expense/
│   │   ├── category/
│   │   └── shared/
│   │
│   ├── nest-modules/                  # Presentation
│   │   ├── auth-module/
│   │   ├── users-module/
│   │   ├── groups-module/
│   │   ├── expenses-module/
│   │   └── database-module/
│   │
│   └── main.ts
│
├── test/
├── envs/
├── docker-compose.dev.yaml
└── package.json
```

## 🚀 Quick Start

### Setup Completo

```bash
# 1. Clonar repositório
git clone <repo>
cd pingos

# 2. Backend
cd backend
npm install
cp envs/.env.dev.example envs/.env.dev

# 3. Iniciar banco (Docker)
docker-compose -f docker-compose.dev.yaml up -d

# 4. Rodar migrações
npm run migrate:ts

# 5. Iniciar backend
npm run start:dev
# Backend: http://localhost:3000

# 6. Frontend (nova aba)
cd ../frontend
npm install
npm run dev
# Frontend: http://localhost:3001
```

### Verificar Instalação

```bash
# Check backend
curl http://localhost:3000/health

# Check banco
docker-compose ps

# Rodar testes
cd backend && npm test
```

## 📚 Documentação Completa

### 🏗️ Arquitetura e Design

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Clean Architecture + DDD, camadas, bounded contexts
- **[DOMAIN.md](./DOMAIN.md)** - Agregados, Value Objects, Domain Events, regras de negócio

### 🔌 API e Desenvolvimento

- **[API.md](./API.md)** - Endpoints REST completos com exemplos de request/response
- **[DEVELOPMENT.md](./DEVELOPMENT.md)** - Setup completo, migrations, testes, debugging
- **[DOCKER.md](./DOCKER.md)** - Guia Docker Compose, profiles, troubleshooting

### 📖 Ordem de Leitura Recomendada

1. **README-MVP.md** (este arquivo) - Visão geral e quick start
2. **ARCHITECTURE.md** - Entender a estrutura geral do sistema
3. **DOMAIN.md** - Compreender os modelos de negócio
4. **DEVELOPMENT.md** - Setup do ambiente e workflow
5. **DOCKER.md** - Gerenciamento de containers
6. **API.md** - Referência de endpoints quando implementar

## 🎓 Próximos Passos

1. **Ler DEVELOPMENT.md** para setup completo
2. **Implementar Fase 1** (Autenticação)
3. **Rodar testes** para garantir qualidade
4. **Deploy local** para validar fluxo completo

---

*MVP focado em entregar valor rápido com arquitetura sólida para evoluir*
