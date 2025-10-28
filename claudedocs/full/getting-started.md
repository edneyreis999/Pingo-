# Getting Started - Pingos

Guia rápido para iniciar o desenvolvimento do projeto Pingos.

---

## 📋 Pré-requisitos

### Ferramentas Necessárias

```bash
# Node.js (versão LTS recomendada: 20.x)
node --version  # deve retornar v20.x.x

# npm ou yarn
npm --version   # 10.x ou superior

# Git
git --version

# Docker e Docker Compose (opcional para desenvolvimento local)
docker --version
docker-compose --version

# PostgreSQL (se não usar Docker)
psql --version  # 15.x ou superior

# React Native CLI
npx react-native --version
```

### Contas e Credenciais

- [ ] Conta Google Cloud Platform (GCP)
- [ ] Conta Meta Business (para WhatsApp API)
- [ ] Conta Twilio ou AWS SNS (para SMS)
- [ ] Conta GitHub (para repositório e CI/CD)

---

## 🚀 Setup Inicial

### 1. Clonar Repositório

```bash
# Criar repositório no GitHub
# Nome sugerido: pingos-app

git clone https://github.com/seu-usuario/pingos-app.git
cd pingos-app
```

### 2. Estrutura de Diretórios

```bash
# Criar estrutura básica
mkdir -p backend frontend claudedocs

# Estrutura completa:
pingos-app/
├── backend/              # NestJS API
├── frontend/             # React Native App
├── claudedocs/          # Documentação técnica (este diretório)
├── .github/
│   └── workflows/       # GitHub Actions CI/CD
├── docker-compose.yml   # Ambiente de desenvolvimento
└── README.md
```

---

## 🔧 Backend Setup (NestJS)

### 1. Criar Projeto NestJS

```bash
cd backend

# Instalar NestJS CLI
npm install -g @nestjs/cli

# Criar projeto
nest new . --skip-git

# Instalar dependências principais
npm install @prisma/client prisma
npm install @nestjs/jwt @nestjs/passport passport passport-jwt
npm install bcrypt class-validator class-transformer
npm install @nestjs/throttler helmet

# Instalar dependências de desenvolvimento
npm install -D @types/node @types/bcrypt @types/passport-jwt
npm install -D jest @nestjs/testing supertest
```

### 2. Configurar Prisma

```bash
# Inicializar Prisma
npx prisma init

# Copiar schema.prisma da documentação
# (já criado em ../prisma/schema.prisma)
cp ../prisma/schema.prisma ./prisma/schema.prisma

# Editar .env com credenciais do banco
nano .env
```

**.env (Exemplo):**
```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pingos_dev?schema=public"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-me"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-me"
JWT_REFRESH_EXPIRES_IN="7d"

# SMS Gateway (Twilio)
TWILIO_ACCOUNT_SID="your-twilio-account-sid"
TWILIO_AUTH_TOKEN="your-twilio-auth-token"
TWILIO_PHONE_NUMBER="+5511999999999"

# WhatsApp Business API (Meta)
WHATSAPP_API_URL="https://graph.facebook.com/v18.0"
WHATSAPP_API_TOKEN="your-meta-api-token"
WHATSAPP_PHONE_NUMBER_ID="your-phone-number-id"

# App
PORT=3000
NODE_ENV="development"
```

### 3. Setup do Banco de Dados

**Opção A: Docker (Recomendado para Dev)**
```bash
# Criar docker-compose.yml na raiz do projeto
cd ..
nano docker-compose.yml
```

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: pingos-db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: pingos_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: pingos-redis
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data

volumes:
  postgres-data:
  redis-data:
```

```bash
# Iniciar serviços
docker-compose up -d

# Verificar status
docker-compose ps
```

**Opção B: PostgreSQL Local**
```bash
# macOS (Homebrew)
brew install postgresql@15
brew services start postgresql@15

# Ubuntu/Debian
sudo apt update
sudo apt install postgresql-15
sudo systemctl start postgresql

# Criar database
psql -U postgres
CREATE DATABASE pingos_dev;
\q
```

### 4. Rodar Migrações

```bash
cd backend

# Gerar migration inicial
npx prisma migrate dev --name init

# Gerar Prisma Client
npx prisma generate

# (Opcional) Seed inicial com categorias padrão
npx prisma db seed
```

**prisma/seed.ts (Opcional):**
```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Categorias padrão
  const categories = [
    { name: 'Alimentação', icon: 'food', color: '#FF6384', isSystem: true },
    { name: 'Transporte', icon: 'car', color: '#36A2EB', isSystem: true },
    { name: 'Moradia', icon: 'home', color: '#FFCE56', isSystem: true },
    { name: 'Saúde', icon: 'health', color: '#4BC0C0', isSystem: true },
    { name: 'Educação', icon: 'school', color: '#9966FF', isSystem: true },
    { name: 'Lazer', icon: 'entertainment', color: '#FF9F40', isSystem: true },
    { name: 'Outros', icon: 'more', color: '#C9CBCF', isSystem: true },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }

  console.log('✅ Seed completo!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

Adicionar ao **package.json:**
```json
{
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  }
}
```

### 5. Criar Módulos Básicos

```bash
# Auth module
nest g module auth
nest g service auth
nest g controller auth

# Users module
nest g module users
nest g service users
nest g controller users

# Groups module
nest g module groups
nest g service groups
nest g controller groups

# Expenses module
nest g module expenses
nest g service expenses
nest g controller expenses

# Categories module
nest g module categories
nest g service categories
nest g controller categories

# Notifications module
nest g module notifications
nest g service notifications

# WhatsApp module
nest g module whatsapp
nest g service whatsapp
nest g controller whatsapp

# Reports module
nest g module reports
nest g service reports
nest g controller reports

# Settings module
nest g module settings
nest g service settings
nest g controller settings
```

### 6. Iniciar Servidor de Desenvolvimento

```bash
# Development mode (hot reload)
npm run start:dev

# Servidor rodando em http://localhost:3000
# Testar: curl http://localhost:3000
```

---

## 📱 Frontend Setup (React Native)

### 1. Criar Projeto React Native

```bash
cd ../frontend

# Opção A: Expo (Recomendado para MVP)
npx create-expo-app . --template blank-typescript

# Opção B: React Native CLI (Bare)
npx react-native init Pingos --template react-native-template-typescript
```

### 2. Instalar Dependências

```bash
# Navegação
npm install @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context

# Formulários e validação
npm install react-hook-form yup @hookform/resolvers

# HTTP Client
npm install axios react-query

# UI Components (opcional)
npm install react-native-paper
npm install react-native-vector-icons

# Gráficos
npm install react-native-chart-kit react-native-svg

# Utilidades
npm install date-fns
npm install react-native-uuid

# Storage
npm install @react-native-async-storage/async-storage

# Deep linking
npm install react-native-deep-linking

# (Se Expo)
npx expo install expo-linking expo-deep-linking
```

### 3. Estrutura de Pastas

```bash
mkdir -p src/{components,screens,navigation,services,hooks,utils,types,context}

# Estrutura completa:
src/
├── components/          # Componentes reutilizáveis
│   ├── common/         # Button, Input, Card, etc
│   ├── expense/        # ExpenseCard, ExpenseForm
│   ├── group/          # GroupCard, MemberList
│   └── report/         # PieChart, LineChart
├── screens/            # Telas da aplicação
│   ├── auth/           # Login, Register, VerifyPhone
│   ├── home/           # Dashboard
│   ├── expenses/       # ExpensesList, CreateExpense
│   ├── groups/         # GroupsList, GroupDetails
│   ├── reports/        # ReportsScreen
│   └── settings/       # SettingsScreen
├── navigation/         # Configuração de rotas
│   ├── AuthNavigator.tsx
│   ├── MainNavigator.tsx
│   └── RootNavigator.tsx
├── services/           # API clients
│   ├── api.ts          # Axios instance
│   ├── authService.ts
│   ├── groupService.ts
│   ├── expenseService.ts
│   └── reportService.ts
├── hooks/              # Custom hooks
│   ├── useAuth.ts
│   ├── useExpenses.ts
│   └── useGroups.ts
├── context/            # React Context
│   ├── AuthContext.tsx
│   └── ThemeContext.tsx
├── utils/              # Utilitários
│   ├── formatters.ts   # Formatar datas, valores
│   └── validators.ts   # Validações
├── types/              # TypeScript types
│   ├── api.types.ts
│   ├── expense.types.ts
│   └── user.types.ts
└── theme/              # Design system
    ├── colors.ts
    ├── typography.ts
    └── spacing.ts
```

### 4. Configurar API Client

**src/services/api.ts:**
```typescript
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = __DEV__
  ? 'http://localhost:3000/api'
  : 'https://api.pingos.com/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para adicionar token
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await AsyncStorage.getItem('refreshToken');
        const response = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken } = response.data;
        await AsyncStorage.setItem('accessToken', accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Logout user
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'user']);
        // Navigate to login
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
```

### 5. Rodar App

```bash
# Expo
npx expo start

# React Native CLI
# iOS
npx react-native run-ios

# Android
npx react-native run-android
```

---

## 🎨 Design System

### Cores

**src/theme/colors.ts:**
```typescript
export const colors = {
  primary: '#6200EE',
  secondary: '#03DAC6',

  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',

  background: '#FFFFFF',
  surface: '#F5F5F5',

  text: {
    primary: '#212121',
    secondary: '#757575',
    disabled: '#BDBDBD',
  },

  status: {
    pending: '#FF9800',
    paid: '#4CAF50',
    overdue: '#F44336',
  },
};
```

### Tipografia

**src/theme/typography.ts:**
```typescript
export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
};
```

---

## 🔐 WhatsApp Business API Setup

### 1. Criar Conta Meta Business

1. Acesse: https://business.facebook.com/
2. Crie uma conta Business
3. Verifique sua empresa (pode levar 1-3 dias)

### 2. Configurar WhatsApp Business API

1. Acesse: https://business.facebook.com/wa/manage/home/
2. Crie um aplicativo WhatsApp Business
3. Adicione um número de telefone
   - Precisa ser um número dedicado (não pode estar em uso no WhatsApp pessoal)
   - Sugestão: comprar chip novo para o projeto
4. Verifique o número via SMS

### 3. Criar Templates de Mensagem

**Template: due_reminder**
```
Categoria: UTILITY
Idioma: pt_BR

Conteúdo:
💳 *{{1}}*

📅 Vencimento: {{2}}
💰 Valor: R$ {{3}}

Para confirmar o pagamento, responda:
*PAGO-{{4}}*

🏠 Grupo: {{5}}

Variáveis:
1. description (expense.description)
2. dueDate (formatado: DD/MM/YYYY)
3. amount (formatado: 45,90)
4. code (expense.metadata.code)
5. groupName (group.name)
```

**Processo de Aprovação:**
- Submeter template para revisão
- Meta aprova em 1-3 dias úteis
- Somente templates aprovados podem ser enviados

### 4. Configurar Webhook

**No Meta Business:**
1. Settings → WhatsApp → Configuration
2. Webhook URL: `https://api.pingos.com/webhooks/whatsapp`
3. Verify Token: gerar token aleatório
4. Subscribe to: `messages`

**No Backend (NestJS):**
```typescript
// src/modules/whatsapp/whatsapp.controller.ts

@Get('webhooks/whatsapp')
verifyWebhook(@Query() query: any) {
  const mode = query['hub.mode'];
  const token = query['hub.verify_token'];
  const challenge = query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    return challenge;
  }

  throw new UnauthorizedException();
}

@Post('webhooks/whatsapp')
handleWebhook(@Body() payload: any) {
  // Processar mensagens recebidas
  return { status: 'ok' };
}
```

---

## ☁️ Deploy no Google Cloud Platform

### 1. Criar Projeto GCP

```bash
# Instalar gcloud CLI
# macOS
brew install --cask google-cloud-sdk

# Linux
curl https://sdk.cloud.google.com | bash

# Inicializar
gcloud init
gcloud config set project pingos-app

# Criar projeto
gcloud projects create pingos-app --name="Pingos"
```

### 2. Configurar Cloud SQL

```bash
# Criar instância PostgreSQL
gcloud sql instances create pingos-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=us-central1

# Criar database
gcloud sql databases create pingos_prod \
  --instance=pingos-db

# Criar usuário
gcloud sql users create pingos \
  --instance=pingos-db \
  --password=SECURE_PASSWORD_HERE
```

### 3. Deploy Backend (Cloud Run)

**Criar Dockerfile:**
```dockerfile
# backend/Dockerfile

FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npx prisma generate
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY package*.json ./

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
```

**Deploy:**
```bash
cd backend

# Build e push
gcloud builds submit --tag gcr.io/pingos-app/backend

# Deploy no Cloud Run
gcloud run deploy backend \
  --image gcr.io/pingos-app/backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars DATABASE_URL="postgresql://..." \
  --set-env-vars JWT_SECRET="..." \
  --add-cloudsql-instances pingos-app:us-central1:pingos-db
```

### 4. Configurar CI/CD (GitHub Actions)

**.github/workflows/backend.yml:**
```yaml
name: Backend CI/CD

on:
  push:
    branches: [main]
    paths:
      - 'backend/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20
      - run: cd backend && npm ci
      - run: cd backend && npm run test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: google-github-actions/setup-gcloud@v1
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY }}
      - run: |
          cd backend
          gcloud builds submit --tag gcr.io/pingos-app/backend
          gcloud run deploy backend --image gcr.io/pingos-app/backend
```

---

## ✅ Checklist de Primeira Implementação

### Backend
- [ ] Setup NestJS
- [ ] Configurar Prisma + PostgreSQL
- [ ] Implementar autenticação (email/senha)
- [ ] Implementar JWT tokens
- [ ] Criar módulo de usuários (CRUD)
- [ ] Criar testes unitários básicos
- [ ] Configurar Docker Compose local
- [ ] Documentar endpoints com Swagger

### Frontend
- [ ] Setup React Native (Expo ou bare)
- [ ] Configurar navegação (Stack + Tabs)
- [ ] Criar design system (cores, tipografia)
- [ ] Implementar telas de autenticação
- [ ] Implementar context de autenticação
- [ ] Integrar com API do backend
- [ ] Configurar deep linking básico

### Infraestrutura
- [ ] Criar conta GCP
- [ ] Configurar Cloud SQL (dev)
- [ ] Criar GitHub repository
- [ ] Configurar CI/CD básico (GitHub Actions)
- [ ] Configurar variáveis de ambiente (secrets)

---

## 📚 Recursos Úteis

### Documentação Oficial
- **NestJS**: https://docs.nestjs.com/
- **Prisma**: https://www.prisma.io/docs
- **React Native**: https://reactnative.dev/docs
- **Expo**: https://docs.expo.dev/
- **WhatsApp Business API**: https://developers.facebook.com/docs/whatsapp

### Ferramentas de Desenvolvimento
- **Postman/Insomnia**: Testar APIs
- **Prisma Studio**: Visualizar banco de dados (`npx prisma studio`)
- **React Native Debugger**: Debug do app
- **Flipper**: Debug avançado React Native

### Comunidades
- **Discord NestJS**: https://discord.gg/nestjs
- **Reddit React Native**: https://reddit.com/r/reactnative
- **Stack Overflow**: Sempre uma boa opção

---

## 🆘 Troubleshooting

### Backend não inicia
```bash
# Verificar se PostgreSQL está rodando
docker-compose ps
# ou
sudo systemctl status postgresql

# Verificar logs
npm run start:dev

# Recriar Prisma Client
npx prisma generate
```

### Erro de migração Prisma
```bash
# Resetar database (apenas dev!)
npx prisma migrate reset

# Criar nova migration
npx prisma migrate dev --name fix_issue
```

### App não conecta com API
```bash
# iOS: usar localhost funciona
# Android emulador: usar 10.0.2.2 ao invés de localhost

# Verificar se API está acessível
curl http://localhost:3000/health
```

### Erro de dependências
```bash
# Limpar caches
rm -rf node_modules package-lock.json
npm install

# React Native
cd ios && pod install && cd ..
npx react-native start --reset-cache
```

---

## 🎯 Próximos Passos

Após setup completo:

1. **Semana 1-2**: Implementar autenticação completa (backend + frontend)
2. **Semana 3-4**: Implementar CRUD de grupos e convites
3. **Semana 5-6**: Implementar gestão de despesas
4. **Semana 7-8**: Integrar WhatsApp Business API
5. **Semana 9-10**: Implementar dashboard e relatórios

Acompanhe o progresso através dos milestones no GitHub!

---

**Dúvidas?** Consulte a [especificação técnica completa](./technical-specification.md) ou os [fluxos de usuário](./user-flows.md).

**Última atualização:** 2025-10-28
