# 🔌 Pingos MVP - API Documentation

## Overview

API REST do Pingos MVP construída com NestJS, seguindo princípios RESTful e Clean Architecture.

## Base URL

```
Development: http://localhost:3000/api
Production: https://api.pingos.com.br/api (futuro)
```

## Authentication

### Fluxo de Autenticação

```
1. Register → Email com link de verificação
2. Verify Email → Ativa conta
3. Login → Recebe access_token + refresh_token
4. Usar access_token em todas as requisições protegidas
5. Refresh token quando access_token expirar
```

### Token Configuration

```yaml
access_token:
  type: JWT
  expiration: 15 minutes
  header: Authorization: Bearer {token}

refresh_token:
  type: JWT
  expiration: 7 days
  storage: httpOnly cookie ou localStorage
  endpoint: POST /auth/refresh
```

---

## 🔐 Authentication Endpoints

### POST /auth/register

Registra novo usuário no sistema.

**Request Body:**
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "password": "Senha@123"
}
```

**Validation Rules:**
- `name`: string, min 2, max 100
- `email`: string, email format, unique
- `password`: string, min 8, 1 uppercase, 1 lowercase, 1 number

**Success Response (201 Created):**
```json
{
  "data": {
    "user_id": "uuid-v4",
    "name": "João Silva",
    "email": "joao@example.com",
    "is_email_verified": false,
    "created_at": "2024-01-15T10:30:00Z"
  },
  "message": "Usuário registrado. Verifique seu email para ativar a conta."
}
```

**Error Responses:**
```json
// 400 Bad Request - Validation Error
{
  "statusCode": 400,
  "message": [
    "email must be a valid email",
    "password must contain at least 1 uppercase letter"
  ],
  "error": "Bad Request"
}

// 409 Conflict - Email Already Exists
{
  "statusCode": 409,
  "message": "Email já está em uso",
  "error": "Conflict"
}
```

---

### POST /auth/verify-email

Verifica email do usuário através do token enviado por email.

**Request Body:**
```json
{
  "token": "crypto-secure-token-32-chars"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "user_id": "uuid-v4",
    "email": "joao@example.com",
    "is_email_verified": true
  },
  "message": "Email verificado com sucesso"
}
```

**Error Responses:**
```json
// 400 Bad Request - Invalid/Expired Token
{
  "statusCode": 400,
  "message": "Token inválido ou expirado",
  "error": "Bad Request"
}
```

---

### POST /auth/login

Autentica usuário e retorna tokens de acesso.

**Request Body:**
```json
{
  "email": "joao@example.com",
  "password": "Senha@123"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "user": {
      "user_id": "uuid-v4",
      "name": "João Silva",
      "email": "joao@example.com"
    },
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 900
  }
}
```

**Error Responses:**
```json
// 401 Unauthorized - Invalid Credentials
{
  "statusCode": 401,
  "message": "Credenciais inválidas",
  "error": "Unauthorized"
}

// 403 Forbidden - Email Not Verified
{
  "statusCode": 403,
  "message": "Email não verificado. Verifique sua caixa de entrada.",
  "error": "Forbidden"
}
```

---

### POST /auth/refresh

Renova access token usando refresh token.

**Request Body:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 900
  }
}
```

**Error Responses:**
```json
// 401 Unauthorized - Invalid Refresh Token
{
  "statusCode": 401,
  "message": "Refresh token inválido ou expirado",
  "error": "Unauthorized"
}
```

---

### POST /auth/forgot-password

Solicita reset de senha via email.

**Request Body:**
```json
{
  "email": "joao@example.com"
}
```

**Success Response (200 OK):**
```json
{
  "message": "Se o email existir, um link de recuperação será enviado"
}
```

*Nota: Sempre retorna sucesso por segurança (não revela se email existe)*

---

### POST /auth/reset-password

Reseta senha usando token enviado por email.

**Request Body:**
```json
{
  "token": "crypto-secure-token-32-chars",
  "new_password": "NovaSenha@456"
}
```

**Success Response (200 OK):**
```json
{
  "message": "Senha alterada com sucesso"
}
```

**Error Responses:**
```json
// 400 Bad Request - Invalid/Expired Token
{
  "statusCode": 400,
  "message": "Token inválido ou expirado",
  "error": "Bad Request"
}
```

---

## 👤 Users Endpoints

### GET /users/me

Retorna informações do usuário autenticado.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "user_id": "uuid-v4",
    "name": "João Silva",
    "email": "joao@example.com",
    "is_email_verified": true,
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

---

### PATCH /users/me

Atualiza informações do usuário autenticado.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "name": "João Pedro Silva"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "user_id": "uuid-v4",
    "name": "João Pedro Silva",
    "email": "joao@example.com",
    "updated_at": "2024-01-16T14:20:00Z"
  }
}
```

---

### PATCH /users/me/password

Altera senha do usuário autenticado.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "current_password": "Senha@123",
  "new_password": "NovaSenha@456"
}
```

**Success Response (200 OK):**
```json
{
  "message": "Senha alterada com sucesso"
}
```

**Error Responses:**
```json
// 401 Unauthorized - Current Password Wrong
{
  "statusCode": 401,
  "message": "Senha atual incorreta",
  "error": "Unauthorized"
}
```

---

## 👥 Groups Endpoints

### POST /groups

Cria novo grupo compartilhado.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "name": "Casa da Família Silva",
  "description": "Despesas compartilhadas da casa"
}
```

**Validation Rules:**
- `name`: string, min 3, max 50, required
- `description`: string, max 200, optional

**Success Response (201 Created):**
```json
{
  "data": {
    "group_id": "uuid-v4",
    "name": "Casa da Família Silva",
    "description": "Despesas compartilhadas da casa",
    "owner_id": "uuid-v4",
    "invite_token": "crypto-secure-token",
    "invite_expires_at": "2024-01-22T10:30:00Z",
    "members": [
      {
        "user_id": "uuid-v4",
        "name": "João Silva",
        "role": "ADMIN",
        "joined_at": "2024-01-15T10:30:00Z"
      }
    ],
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
```json
// 400 Bad Request - User At Group Limit
{
  "statusCode": 400,
  "message": "Você atingiu o limite de 5 grupos",
  "error": "Bad Request"
}
```

---

### GET /groups

Lista todos os grupos do usuário autenticado.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "group_id": "uuid-v4",
      "name": "Casa da Família Silva",
      "description": "Despesas compartilhadas da casa",
      "role": "ADMIN",
      "member_count": 3,
      "created_at": "2024-01-15T10:30:00Z"
    },
    {
      "group_id": "uuid-v4-2",
      "name": "Apartamento Praia",
      "description": null,
      "role": "MEMBER",
      "member_count": 5,
      "created_at": "2024-01-10T08:00:00Z"
    }
  ],
  "meta": {
    "total": 2
  }
}
```

---

### GET /groups/:group_id

Retorna detalhes de um grupo específico.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "group_id": "uuid-v4",
    "name": "Casa da Família Silva",
    "description": "Despesas compartilhadas da casa",
    "owner_id": "uuid-v4",
    "invite_token": "crypto-secure-token",
    "invite_expires_at": "2024-01-22T10:30:00Z",
    "members": [
      {
        "user_id": "uuid-v4",
        "name": "João Silva",
        "email": "joao@example.com",
        "role": "ADMIN",
        "joined_at": "2024-01-15T10:30:00Z"
      },
      {
        "user_id": "uuid-v4-2",
        "name": "Maria Silva",
        "email": "maria@example.com",
        "role": "MEMBER",
        "joined_at": "2024-01-16T14:20:00Z"
      }
    ],
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
```json
// 403 Forbidden - Not A Member
{
  "statusCode": 403,
  "message": "Você não tem acesso a este grupo",
  "error": "Forbidden"
}

// 404 Not Found
{
  "statusCode": 404,
  "message": "Grupo não encontrado",
  "error": "Not Found"
}
```

---

### PATCH /groups/:group_id

Atualiza informações do grupo.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "name": "Casa Família Silva - Atualizado",
  "description": "Nova descrição"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "group_id": "uuid-v4",
    "name": "Casa Família Silva - Atualizado",
    "description": "Nova descrição",
    "updated_at": "2024-01-17T09:15:00Z"
  }
}
```

**Error Responses:**
```json
// 403 Forbidden - Not Admin
{
  "statusCode": 403,
  "message": "Apenas administradores podem editar o grupo",
  "error": "Forbidden"
}
```

---

### POST /groups/:group_id/invite

Gera novo link de convite para o grupo.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "days_valid": 7,
  "max_uses": 10
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "invite_token": "new-crypto-secure-token",
    "invite_url": "https://pingos.com.br/join/new-crypto-secure-token",
    "expires_at": "2024-01-24T10:30:00Z",
    "max_uses": 10,
    "current_uses": 0
  }
}
```

---

### POST /groups/join

Entra em grupo usando link de convite.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "invite_token": "crypto-secure-token"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "group_id": "uuid-v4",
    "name": "Casa da Família Silva",
    "role": "MEMBER",
    "joined_at": "2024-01-17T11:45:00Z"
  },
  "message": "Você entrou no grupo com sucesso"
}
```

**Error Responses:**
```json
// 400 Bad Request - Invalid/Expired Token
{
  "statusCode": 400,
  "message": "Link de convite inválido ou expirado",
  "error": "Bad Request"
}

// 400 Bad Request - User At Group Limit
{
  "statusCode": 400,
  "message": "Você atingiu o limite de 5 grupos",
  "error": "Bad Request"
}

// 400 Bad Request - Group At Member Limit
{
  "statusCode": 400,
  "message": "O grupo atingiu o limite de 10 membros",
  "error": "Bad Request"
}
```

---

### DELETE /groups/:group_id/members/:user_id

Remove membro do grupo.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (204 No Content)**

**Error Responses:**
```json
// 403 Forbidden - Not Admin
{
  "statusCode": 403,
  "message": "Apenas administradores podem remover membros",
  "error": "Forbidden"
}

// 400 Bad Request - Cannot Remove Owner
{
  "statusCode": 400,
  "message": "O dono do grupo não pode ser removido",
  "error": "Bad Request"
}
```

---

### PATCH /groups/:group_id/members/:user_id/role

Altera papel (role) de um membro do grupo.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "role": "ADMIN"
}
```

**Valid Roles:** `ADMIN`, `MEMBER`, `VIEWER`

**Success Response (200 OK):**
```json
{
  "data": {
    "user_id": "uuid-v4",
    "name": "Maria Silva",
    "role": "ADMIN",
    "updated_at": "2024-01-17T13:20:00Z"
  }
}
```

---

### DELETE /groups/:group_id

Deleta grupo (soft delete).

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (204 No Content)**

**Error Responses:**
```json
// 403 Forbidden - Not Owner
{
  "statusCode": 403,
  "message": "Apenas o dono pode deletar o grupo",
  "error": "Forbidden"
}
```

---

## 💰 Expenses Endpoints

### POST /groups/:group_id/expenses

Cria nova despesa no grupo.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body (Despesa Pontual):**
```json
{
  "description": "Conta de Luz - Janeiro",
  "amount": 250.75,
  "category_id": "uuid-v4",
  "expense_date": "2024-01-15",
  "is_recurrent": false
}
```

**Request Body (Despesa Recorrente):**
```json
{
  "description": "Aluguel",
  "amount": 1500.00,
  "category_id": "uuid-v4",
  "expense_date": "2024-01-05",
  "is_recurrent": true,
  "recurrence_pattern": {
    "frequency": "MONTHLY",
    "interval": 1,
    "start_date": "2024-01-05",
    "end_date": "2024-12-05"
  }
}
```

**Validation Rules:**
- `description`: string, min 3, max 100, required
- `amount`: number, positive, max 2 decimals, max 999999.99, required
- `category_id`: uuid, must exist, required
- `expense_date`: date, not > 1 year future, required
- `recurrence_pattern.frequency`: enum (DAILY, WEEKLY, BIWEEKLY, MONTHLY, YEARLY)
- `recurrence_pattern.interval`: integer, min 1

**Success Response (201 Created):**
```json
{
  "data": {
    "expense_id": "uuid-v4",
    "group_id": "uuid-v4",
    "description": "Aluguel",
    "amount": 1500.00,
    "category": {
      "category_id": "uuid-v4",
      "name": "Moradia",
      "icon": "🏠",
      "color": "#3B82F6"
    },
    "expense_date": "2024-01-05",
    "is_recurrent": true,
    "recurrence_pattern": {
      "frequency": "MONTHLY",
      "interval": 1,
      "start_date": "2024-01-05",
      "end_date": "2024-12-05"
    },
    "is_paid": false,
    "created_by": {
      "user_id": "uuid-v4",
      "name": "João Silva"
    },
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
```json
// 403 Forbidden - No Permission
{
  "statusCode": 403,
  "message": "Você não tem permissão para criar despesas neste grupo",
  "error": "Forbidden"
}

// 404 Not Found - Category Not Found
{
  "statusCode": 404,
  "message": "Categoria não encontrada",
  "error": "Not Found"
}
```

---

### GET /groups/:group_id/expenses

Lista despesas do grupo com filtros e paginação.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Query Parameters:**
```
?page=1
&per_page=20
&sort=date
&sort_dir=desc
&category_id=uuid-v4
&is_paid=false
&is_recurrent=false
&date_from=2024-01-01
&date_to=2024-01-31
```

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "expense_id": "uuid-v4",
      "description": "Conta de Luz - Janeiro",
      "amount": 250.75,
      "category": {
        "category_id": "uuid-v4",
        "name": "Moradia",
        "icon": "🏠",
        "color": "#3B82F6"
      },
      "expense_date": "2024-01-15",
      "is_recurrent": false,
      "is_paid": false,
      "created_by": {
        "user_id": "uuid-v4",
        "name": "João Silva"
      },
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "meta": {
    "total": 45,
    "current_page": 1,
    "per_page": 20,
    "last_page": 3
  }
}
```

---

### GET /groups/:group_id/expenses/:expense_id

Retorna detalhes de uma despesa específica.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "expense_id": "uuid-v4",
    "group_id": "uuid-v4",
    "description": "Aluguel",
    "amount": 1500.00,
    "category": {
      "category_id": "uuid-v4",
      "name": "Moradia",
      "icon": "🏠",
      "color": "#3B82F6"
    },
    "expense_date": "2024-01-05",
    "is_recurrent": true,
    "recurrence_pattern": {
      "frequency": "MONTHLY",
      "interval": 1,
      "start_date": "2024-01-05",
      "end_date": "2024-12-05"
    },
    "parent_expense_id": null,
    "is_paid": false,
    "payment_proof_url": null,
    "created_by": {
      "user_id": "uuid-v4",
      "name": "João Silva"
    },
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
}
```

---

### PATCH /groups/:group_id/expenses/:expense_id

Atualiza despesa (apenas se não estiver paga).

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "description": "Conta de Luz - Janeiro (Revisado)",
  "amount": 275.50,
  "category_id": "uuid-v4",
  "expense_date": "2024-01-16"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "expense_id": "uuid-v4",
    "description": "Conta de Luz - Janeiro (Revisado)",
    "amount": 275.50,
    "updated_at": "2024-01-17T14:25:00Z"
  }
}
```

**Error Responses:**
```json
// 400 Bad Request - Already Paid
{
  "statusCode": 400,
  "message": "Despesas pagas não podem ser editadas",
  "error": "Bad Request"
}
```

---

### POST /groups/:group_id/expenses/:expense_id/pay

Confirma pagamento da despesa.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Request Body:**
```json
{
  "payment_proof_url": "https://storage.example.com/receipts/abc123.jpg"
}
```

**Success Response (200 OK):**
```json
{
  "data": {
    "expense_id": "uuid-v4",
    "is_paid": true,
    "paid_by": {
      "user_id": "uuid-v4",
      "name": "Maria Silva"
    },
    "paid_at": "2024-01-17T15:30:00Z",
    "payment_proof_url": "https://storage.example.com/receipts/abc123.jpg"
  },
  "message": "Pagamento confirmado com sucesso"
}
```

---

### DELETE /groups/:group_id/expenses/:expense_id

Arquiva despesa (soft delete).

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (204 No Content)**

**Error Responses:**
```json
// 403 Forbidden - Not Creator Or Admin
{
  "statusCode": 403,
  "message": "Apenas o criador ou administradores podem arquivar esta despesa",
  "error": "Forbidden"
}
```

---

### GET /groups/:group_id/expenses/summary

Retorna resumo financeiro do grupo.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Query Parameters:**
```
?date_from=2024-01-01
&date_to=2024-01-31
```

**Success Response (200 OK):**
```json
{
  "data": {
    "period": {
      "from": "2024-01-01",
      "to": "2024-01-31"
    },
    "total_expenses": 5450.75,
    "total_paid": 3200.00,
    "total_pending": 2250.75,
    "expenses_count": 23,
    "paid_count": 15,
    "pending_count": 8,
    "by_category": [
      {
        "category_id": "uuid-v4",
        "name": "Moradia",
        "icon": "🏠",
        "color": "#3B82F6",
        "total": 2500.00,
        "percentage": 45.87
      },
      {
        "category_id": "uuid-v4-2",
        "name": "Alimentação",
        "icon": "🍔",
        "color": "#EF4444",
        "total": 1200.50,
        "percentage": 22.02
      }
    ],
    "by_member": [
      {
        "user_id": "uuid-v4",
        "name": "João Silva",
        "created_count": 12,
        "created_total": 2800.00,
        "paid_count": 8,
        "paid_total": 1500.00
      }
    ]
  }
}
```

---

## 📂 Categories Endpoints

### GET /categories

Lista todas as categorias disponíveis.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "category_id": "uuid-v4",
      "name": "Moradia",
      "icon": "🏠",
      "color": "#3B82F6",
      "is_active": true
    },
    {
      "category_id": "uuid-v4-2",
      "name": "Alimentação",
      "icon": "🍔",
      "color": "#EF4444",
      "is_active": true
    },
    {
      "category_id": "uuid-v4-3",
      "name": "Transporte",
      "icon": "🚗",
      "color": "#10B981",
      "is_active": true
    }
  ],
  "meta": {
    "total": 9
  }
}
```

---

### POST /categories

Cria nova categoria customizada (futuro - não disponível no MVP).

---

## 🚨 Error Handling

### Standard Error Response

Todas as respostas de erro seguem o formato padrão:

```json
{
  "statusCode": 400,
  "message": "Mensagem de erro descritiva",
  "error": "Bad Request",
  "timestamp": "2024-01-17T10:30:00Z",
  "path": "/api/groups/uuid-v4/expenses"
}
```

### HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Request succeeded |
| 201 | Created | Resource created successfully |
| 204 | No Content | Request succeeded, no content to return |
| 400 | Bad Request | Invalid request data or business rule violation |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Valid token but insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource conflict (e.g., duplicate email) |
| 422 | Unprocessable Entity | Validation errors |
| 500 | Internal Server Error | Unexpected server error |

---

## 🔒 Authorization Rules

### Resource Access Matrix

| Endpoint | Owner | Admin | Member | Viewer |
|----------|-------|-------|--------|--------|
| Create Group | ✅ | ✅ | ✅ | ✅ |
| View Group | ✅ | ✅ | ✅ | ✅ |
| Edit Group | ✅ | ✅ | ❌ | ❌ |
| Delete Group | ✅ | ❌ | ❌ | ❌ |
| Invite Members | ✅ | ✅ | ❌ | ❌ |
| Remove Members | ✅ | ✅ | ❌ | ❌ |
| Change Roles | ✅ | ✅ | ❌ | ❌ |
| Create Expense | ✅ | ✅ | ✅ | ❌ |
| View Expenses | ✅ | ✅ | ✅ | ✅ |
| Edit Expense | ✅* | ✅* | ✅** | ❌ |
| Delete Expense | ✅* | ✅ | ✅** | ❌ |
| Confirm Payment | ✅ | ✅ | ✅ | ❌ |

\* Owner/Admin podem editar/deletar qualquer despesa
\*\* Member apenas suas próprias despesas

---

## 📊 Rate Limiting

```yaml
General Endpoints:
  rate: 100 requests/minute
  burst: 20 requests/second

Authentication:
  rate: 10 requests/minute
  burst: 3 requests/10 seconds

File Upload:
  rate: 20 requests/minute
  max_size: 5MB
```

---

## 🔄 Pagination

Endpoints de listagem suportam paginação:

**Default Parameters:**
```
page=1 (first page)
per_page=20 (items per page, max 100)
```

**Response Meta:**
```json
{
  "meta": {
    "total": 150,
    "current_page": 1,
    "per_page": 20,
    "last_page": 8
  }
}
```

---

## 🎯 Filtering & Sorting

### Common Filters

```
?sort=created_at          # Campo para ordenar
&sort_dir=desc            # Direção (asc/desc)
&search=termo             # Busca textual
&is_active=true           # Filtro booleano
&date_from=2024-01-01     # Data inicial
&date_to=2024-01-31       # Data final
```

---

## 📚 Related Documentation

- [Architecture Overview](./ARCHITECTURE.md)
- [Domain Models](./DOMAIN.md)
- [Development Setup](./DEVELOPMENT.md)

---

*API RESTful seguindo princípios Clean Architecture*
