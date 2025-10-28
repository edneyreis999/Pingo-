# 🐳 Pingos MVP - Docker Guide

## Overview

Guia completo de uso do Docker Compose para desenvolvimento do Pingos MVP.

## 📦 Services Available

### Core Services (Always Available)

#### PostgreSQL Database (`db`)

- **Image**: postgres:15-alpine
- **Port**: 5432
- **Container**: pingos-db-dev
- **Purpose**: Banco de dados principal da aplicação

### Optional Services (Profiles)

#### Backend NestJS (`app`) - Profile: `full`

- **Port**: 3000
- **Container**: pingos-app-dev
- **Purpose**: API REST do backend com hot reload

#### Frontend Next.js (`frontend`) - Profile: `full`

- **Port**: 3001
- **Container**: pingos-frontend-dev
- **Purpose**: Interface web com hot reload

#### PgAdmin (`pgadmin`) - Profile: `tools`

- **Port**: 5050
- **Container**: pingos-pgadmin-dev
- **Purpose**: Interface web para gerenciar PostgreSQL

---

## 🚀 Quick Start

### Modo 1: Apenas Banco de Dados (Recomendado para Desenvolvimento)

Use este modo quando quiser rodar backend e frontend localmente com `npm run start:dev`.

```bash
# Iniciar apenas PostgreSQL
docker-compose -f docker-compose.dev.yaml up -d

# Verificar status
docker-compose -f docker-compose.dev.yaml ps

# Ver logs
docker-compose -f docker-compose.dev.yaml logs -f db
```

**Workflow:**

```bash
# Terminal 1: Banco de dados
docker-compose -f docker-compose.dev.yaml up -d

# Terminal 2: Backend
cd backend
npm install
npm run migrate:ts
npm run start:dev

# Terminal 3: Frontend
cd frontend
npm install
npm run dev
```

---

### Modo 2: Stack Completo (Full Profile)

Use este modo para testar a stack completa containerizada.

```bash
# Iniciar todos os serviços
docker-compose -f docker-compose.dev.yaml --profile full up -d

# Ver logs de todos os serviços
docker-compose -f docker-compose.dev.yaml --profile full logs -f

# Ver logs apenas do backend
docker-compose -f docker-compose.dev.yaml logs -f app
```

**Vantagens:**

- ✅ Ambiente mais próximo de produção
- ✅ Tudo containerizado
- ✅ Fácil compartilhar ambiente com time

**Desvantagens:**

- ⚠️ Hot reload pode ser mais lento
- ⚠️ Debugging mais complexo
- ⚠️ Maior uso de recursos

---

### Modo 3: Com Ferramentas de Desenvolvimento (Tools Profile)

Adiciona PgAdmin para gerenciar o banco visualmente.

```bash
# Iniciar banco + PgAdmin
docker-compose -f docker-compose.dev.yaml --profile tools up -d

# Acessar PgAdmin
open http://localhost:5050
```

**Credentials PgAdmin:**

- Email: `admin@pingos.com.br`
- Password: `admin`

**Conectar ao PostgreSQL via PgAdmin:**

1. Add New Server
2. General > Name: `Pingos Dev`
3. Connection:
   - Host: `db` (nome do container)
   - Port: `5432`
   - Database: `pingos_dev`
   - Username: `postgres`
   - Password: `postgres`

---

## 🔧 Common Commands

### Starting Services

```bash
# Apenas banco de dados
docker-compose -f docker-compose.dev.yaml up -d

# Stack completo (banco + backend + frontend)
docker-compose -f docker-compose.dev.yaml --profile full up -d

# Com PgAdmin (banco + pgadmin)
docker-compose -f docker-compose.dev.yaml --profile tools up -d

# Tudo junto (banco + backend + frontend + pgadmin)
docker-compose -f docker-compose.dev.yaml --profile full --profile tools up -d

# Modo foreground (ver logs direto)
docker-compose -f docker-compose.dev.yaml up
```

### Stopping Services

```bash
# Parar todos os serviços
docker-compose -f docker-compose.dev.yaml down

# Parar e remover volumes (CUIDADO: deleta dados do banco!)
docker-compose -f docker-compose.dev.yaml down -v

# Parar apenas um serviço
docker-compose -f docker-compose.dev.yaml stop db
```

### Viewing Logs

```bash
# Logs de todos os serviços
docker-compose -f docker-compose.dev.yaml logs -f

# Logs de um serviço específico
docker-compose -f docker-compose.dev.yaml logs -f db
docker-compose -f docker-compose.dev.yaml logs -f app

# Últimas 100 linhas
docker-compose -f docker-compose.dev.yaml logs --tail=100 db
```

### Managing Containers

```bash
# Ver status dos containers
docker-compose -f docker-compose.dev.yaml ps

# Restart de um serviço
docker-compose -f docker-compose.dev.yaml restart db

# Rebuild de um serviço
docker-compose -f docker-compose.dev.yaml up -d --build app

# Entrar no container
docker exec -it pingos-db-dev bash
docker exec -it pingos-app-dev bash
```

---

## 🗄️ Database Management

### Connecting to PostgreSQL

#### Via Docker Exec

```bash
# Conectar via psql
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev

# Comandos úteis no psql:
# \dt                 - listar tabelas
# \d users            - descrever tabela users
# \q                  - sair
```

#### Via Local psql Client

```bash
# Se você tem psql instalado localmente
psql -h localhost -p 5432 -U postgres -d pingos_dev
# Password: postgres
```

#### Via DBeaver/DataGrip/TablePlus

```
Host: localhost
Port: 5432
Database: pingos_dev
Username: postgres
Password: postgres
```

### Backup & Restore

#### Backup

```bash
# Backup completo
docker exec pingos-db-dev pg_dump -U postgres pingos_dev > backup_$(date +%Y%m%d_%H%M%S).sql

# Backup apenas schema
docker exec pingos-db-dev pg_dump -U postgres --schema-only pingos_dev > schema.sql

# Backup apenas dados
docker exec pingos-db-dev pg_dump -U postgres --data-only pingos_dev > data.sql
```

#### Restore

```bash
# Restore de backup
docker exec -i pingos-db-dev psql -U postgres -d pingos_dev < backup.sql

# Criar banco novo e restore
docker exec pingos-db-dev createdb -U postgres pingos_test
docker exec -i pingos-db-dev psql -U postgres -d pingos_test < backup.sql
```

#### Reset Database

```bash
# Opção 1: Remover volume (deleta TODOS os dados)
docker-compose -f docker-compose.dev.yaml down -v
docker-compose -f docker-compose.dev.yaml up -d

# Opção 2: Drop e recreate (mantém container)
docker exec -it pingos-db-dev psql -U postgres -c "DROP DATABASE pingos_dev;"
docker exec -it pingos-db-dev psql -U postgres -c "CREATE DATABASE pingos_dev;"

# Rodar migrations novamente
cd backend && npm run migrate:ts
```

---

## 🔐 Environment Variables

### Default Values

O docker-compose usa valores padrão seguros para desenvolvimento:

```yaml
DB_DATABASE: pingos_dev
DB_USERNAME: postgres
DB_PASSWORD: postgres
DB_PORT: 5432
PGADMIN_EMAIL: admin@pingos.com.br
PGADMIN_PASSWORD: admin
PGADMIN_PORT: 5050
```

### Custom Values

Para customizar, crie um arquivo `.env` na raiz do projeto:

```bash
# .env
DB_DATABASE=meu_banco
DB_USERNAME=meu_usuario
DB_PASSWORD=senha_segura
DB_PORT=5433
PGADMIN_PORT=8080
```

Depois inicie os serviços:

```bash
docker-compose -f docker-compose.dev.yaml --env-file .env up -d
```

---

## 📊 Monitoring & Debugging

### Container Health

```bash
# Ver health status
docker-compose -f docker-compose.dev.yaml ps

# Inspecionar container
docker inspect pingos-db-dev

# Ver resource usage
docker stats pingos-db-dev
```

### Database Queries

```bash
# Ver queries ativas
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev -c "
SELECT pid, age(clock_timestamp(), query_start), usename, query
FROM pg_stat_activity
WHERE query != '<IDLE>' AND query NOT ILIKE '%pg_stat_activity%'
ORDER BY query_start desc;
"

# Ver tamanho do banco
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev -c "
SELECT pg_size_pretty(pg_database_size('pingos_dev'));
"

# Ver tamanho das tabelas
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev -c "
SELECT
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
"
```

---

## 🧹 Cleanup

### Remove Unused Resources

```bash
# Parar e remover containers
docker-compose -f docker-compose.dev.yaml down

# Parar e remover containers + volumes
docker-compose -f docker-compose.dev.yaml down -v

# Remover volumes órfãos
docker volume prune

# Remover imagens não usadas
docker image prune

# Cleanup completo (cuidado!)
docker system prune -a --volumes
```

### Free Disk Space

```bash
# Ver uso de disco do Docker
docker system df

# Remover tudo que não está sendo usado
docker system prune -a --volumes
```

---

## 🐛 Troubleshooting

### PostgreSQL não inicia

**Sintomas:**

- Container sai imediatamente após iniciar
- Erro "database system is shut down"

**Soluções:**

```bash
# 1. Ver logs detalhados
docker-compose -f docker-compose.dev.yaml logs db

# 2. Verificar permissões do volume
docker volume inspect pingos_postgres-data

# 3. Remover volume corrompido e recriar
docker-compose -f docker-compose.dev.yaml down -v
docker-compose -f docker-compose.dev.yaml up -d
```

### Port already in use

**Sintomas:**

- Erro "bind: address already in use"

**Soluções:**

```bash
# Ver o que está usando a porta
lsof -i :5432

# Matar processo
kill -9 <PID>

# Ou mudar porta no .env
echo "DB_PORT=5433" >> .env
docker-compose -f docker-compose.dev.yaml up -d
```

### Container keeps restarting

**Sintomas:**

- Container reinicia constantemente
- Status "Restarting"

**Soluções:**

```bash
# Ver logs do crash
docker logs pingos-db-dev

# Iniciar em foreground para debug
docker-compose -f docker-compose.dev.yaml up db

# Verificar health check
docker inspect pingos-db-dev | grep -A 10 Health
```

### Can't connect to database

**Sintomas:**

- Backend não conecta ao banco
- Erro "Connection refused"

**Soluções:**

```bash
# 1. Verificar se banco está rodando
docker-compose -f docker-compose.dev.yaml ps

# 2. Testar conexão
docker exec -it pingos-db-dev psql -U postgres -d pingos_dev

# 3. Verificar network
docker network ls
docker network inspect pingos_pingos-network

# 4. Verificar variáveis de ambiente do backend
docker exec pingos-app-dev env | grep DB_
```

### Volume permission issues

**Sintomas:**

- Erro de permissão ao acessar dados
- "Permission denied"

**Soluções:**

```bash
# Ver permissões do volume
docker volume inspect pingos_postgres-data

# Remover e recriar volume
docker-compose -f docker-compose.dev.yaml down -v
docker volume rm pingos_postgres-data
docker-compose -f docker-compose.dev.yaml up -d
```

---

## 📚 Best Practices

### Development

1. **Use Modo 1 (apenas banco)** para desenvolvimento diário
2. **Commit sem volumes** - nunca versione dados do banco
3. **Backup regular** - faça dump antes de mudanças grandes
4. **Use migrations** - sempre via Sequelize, nunca SQL direto
5. **Reset limpo** - prefira `down -v` + migrations a editar dados

### Production

1. **Nunca use defaults** - sempre customizar senhas
2. **Use secrets** - não coloque senhas no docker-compose
3. **Backup automatizado** - configure cronjobs de backup
4. **Monitoring** - adicione health checks e alertas
5. **Read replicas** - considere para escala

### Security

1. **Passwords fortes** - use geradores de senha
2. **Network isolation** - crie networks separadas
3. **Least privilege** - usuários com permissões mínimas
4. **SSL/TLS** - habilite em produção
5. **Audit logs** - ative logging de acessos

---

## 📖 Related Documentation

- [Development Guide](./DEVELOPMENT.md)
- [Architecture Overview](./ARCHITECTURE.md)
- [API Documentation](./API.md)
- [Domain Models](./DOMAIN.md)

---

*Docker setup for Pingos MVP development environment*
