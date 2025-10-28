# 💧 Pingos - Gestão Financeira Compartilhada

Aplicativo mobile para gerenciamento de finanças pessoais e compartilhadas, com notificações automáticas via WhatsApp.

---

## 📱 Sobre o Projeto

Pingos é uma solução completa para gerenciamento de despesas em grupos (famílias, república, amigos), com foco em:

- 🏠 **Grupos Colaborativos**: Organize despesas por grupos com múltiplos membros
- 📅 **Despesas Recorrentes**: Configure contas mensais, semanais ou personalizadas
- 💬 **Notificações WhatsApp**: Alertas automáticos de vencimento e confirmação de pagamento
- 📊 **Relatórios Visuais**: Acompanhe seus gastos com gráficos intuitivos
- 🔒 **Segurança**: Conformidade com LGPD e criptografia end-to-end

---

## 🚀 Stack Tecnológica

### Backend

- **NestJS** - Framework Node.js escalável e modular
- **Prisma ORM** - Type-safe database access
- **PostgreSQL** - Banco de dados relacional
- **WhatsApp Business API** - Integração oficial para notificações
- **JWT** - Autenticação stateless e segura

### Frontend

- **React Native** - Desenvolvimento cross-platform (iOS + Android)
- **TypeScript** - Type safety e melhor DX
- **React Navigation** - Navegação nativa
- **React Query** - Data fetching e cache
- **Chart Kit** - Visualização de dados

### Infraestrutura

- **Google Cloud Platform (GCP)** - Cloud hosting
- **Cloud SQL** - Banco de dados gerenciado
- **Cloud Run** - Serverless containers
- **GitHub Actions** - CI/CD automatizado
- **Docker** - Containerização

---

## 📂 Estrutura do Repositório

```
pingos/
├── backend/                 # API NestJS
│   ├── src/
│   │   ├── modules/        # Módulos da aplicação
│   │   ├── common/         # Utilitários compartilhados
│   │   └── config/         # Configurações
│   ├── prisma/
│   │   └── schema.prisma   # Schema do banco de dados
│   └── test/               # Testes automatizados
│
├── frontend/               # App React Native
│   ├── src/
│   │   ├── components/     # Componentes reutilizáveis
│   │   ├── screens/        # Telas da aplicação
│   │   ├── navigation/     # Configuração de rotas
│   │   ├── services/       # API clients
│   │   └── theme/          # Design system
│   └── assets/             # Imagens e fontes
│
├── claudedocs/             # Documentação técnica
│   ├── technical-specification.md
│   ├── user-flows.md
│   └── getting-started.md
│
├── .github/
│   └── workflows/          # GitHub Actions
│
└── docker-compose.yml      # Ambiente de desenvolvimento
```

---

## 🏁 Quick Start

### Pré-requisitos

- Node.js 20+ e npm
- PostgreSQL 15+ (ou Docker)
- React Native development environment

### 1. Clonar Repositório

```bash
git clone https://github.com/seu-usuario/pingos.git
cd pingos
```

### 2. Setup Backend

```bash
cd backend
npm install

# Copiar .env de exemplo
cp .env.example .env

# Editar .env com suas credenciais

# Iniciar banco de dados (Docker)
docker-compose up -d

# Rodar migrações
npx prisma migrate dev

# Iniciar servidor
npm run start:dev
```

### 3. Setup Frontend

```bash
cd frontend
npm install

# iOS
npx react-native run-ios

# Android
npx react-native run-android
```

### Documentação Completa

Para instruções detalhadas, consulte o [**Guia de Getting Started**](./claudedocs/getting-started.md).

---

## 📖 Documentação

- **[Especificação Técnica](./claudedocs/technical-specification.md)** - Arquitetura completa e decisões técnicas
- **[Fluxos de Usuário](./claudedocs/user-flows.md)** - Diagramas de sequência e casos de uso
- **[Getting Started](./claudedocs/getting-started.md)** - Setup e primeiros passos
- **[Schema Prisma](./prisma/schema.prisma)** - Modelo de dados

---

## 🎯 Features

### MVP (v1.0) - 4.5 meses

- [x] Especificação técnica completa
- [ ] Autenticação (email/senha + OTP SMS)
- [ ] Gestão de grupos (criar, convidar, gerenciar membros)
- [ ] CRUD de despesas (pontuais e recorrentes)
- [ ] Categorização de despesas
- [ ] Notificações WhatsApp (vencimento e confirmação)
- [ ] Confirmação de pagamento via WhatsApp
- [ ] Dashboard com totais consolidados
- [ ] Relatórios gráficos (pizza e linhas)

### Pós-MVP (v2.0)

- [ ] Divisão de pagamento entre membros
- [ ] Upload de comprovantes/notas fiscais
- [ ] Geração automática de QR Code PIX
- [ ] OCR para extrair dados de boletos
- [ ] Exportação de relatórios (PDF/Excel)
- [ ] Notificações push in-app
- [ ] Integração com Open Finance
- [ ] Modo offline com sincronização

---

## 🗓️ Roadmap

### Fase 1: Fundação

Infraestrutura básica e autenticação

### Fase 2: Grupos e Despesas

Funcionalidades core de gestão

### Fase 3: Integração WhatsApp

Notificações e confirmação via WhatsApp

### Fase 4: Relatórios e Dashboard

Visualização de dados e insights

### Fase 5: Refinamentos e MVP

Polimento e lançamento MVP

**Total:** ~18 semanas (~4.5 meses)

Veja o [roadmap detalhado](./claudedocs/technical-specification.md#-roadmap-de-implementação) na especificação técnica.

---

## 🔐 Segurança e Compliance

- **LGPD Compliant**: Conformidade com Lei Geral de Proteção de Dados
- **Criptografia**: TLS 1.3 em trânsito, bcrypt para senhas
- **Autenticação**: JWT com refresh tokens
- **Auditoria**: Logs de acesso e alterações
- **Soft Delete**: Dados deletados são anonimizados após 90 dias

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'feat: adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

### Convenção de Commits

Seguimos o [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: adiciona nova funcionalidade
fix: corrige bug
docs: atualiza documentação
style: formatação de código
refactor: refatoração de código
test: adiciona ou corrige testes
chore: tarefas de manutenção
```

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](./LICENSE) para mais detalhes.

---

<p align="center">
  Feito com 💙 pela equipe Pingos
</p>
