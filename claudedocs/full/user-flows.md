# Fluxos de Usuário - Pingos

## 📱 Fluxos Críticos Detalhados

Este documento descreve os principais fluxos de usuário da aplicação Pingos, incluindo casos de sucesso, casos de erro e variações.

---

## 1. Autenticação e Onboarding

### 1.1 Cadastro de Novo Usuário

**Fluxo Principal:**
```
Usuário                 App                      Backend                SMS Gateway
   |                     |                         |                        |
   |--[Abre app]-------->|                         |                        |
   |                     |                         |                        |
   |<--[Tela Login]------|                         |                        |
   |                     |                         |                        |
   |--[Clica Cadastro]-->|                         |                        |
   |                     |                         |                        |
   |<--[Formulário]------|                         |                        |
   |  (email, senha,     |                         |                        |
   |   nome, telefone)   |                         |                        |
   |                     |                         |                        |
   |--[Preenche dados]-->|                         |                        |
   |                     |                         |                        |
   |--[Envia]----------->|--[POST /auth/register]->|                        |
   |                     |                         |--[Valida dados]        |
   |                     |                         |--[Cria usuário]        |
   |                     |                         |--[Gera OTP]            |
   |                     |                         |--[Envia SMS]---------->|
   |                     |                         |                        |--[SMS enviado]
   |                     |<--[201 Created]---------|                        |
   |                     |  {user, tempToken}      |                        |
   |                     |                         |                        |
   |<--[Tela Verificação]|                         |                        |
   |  "Digite código SMS"|                         |                        |
   |                     |                         |                        |
   |<--[SMS: 123456]-----|-------------------------|------------------------|
   |                     |                         |                        |
   |--[Digite 123456]--->|                         |                        |
   |                     |                         |                        |
   |--[Verifica]-------->|--[POST /auth/verify]-->|                        |
   |                     |                         |--[Valida OTP]          |
   |                     |                         |--[Ativa usuário]       |
   |                     |                         |--[Gera JWT tokens]     |
   |                     |<--[200 OK]--------------|                        |
   |                     |  {accessToken, refresh} |                        |
   |                     |                         |                        |
   |<--[Home Dashboard]--|                         |                        |
   |  (Onboarding tour)  |                         |                        |
```

**Casos de Erro:**

1. **Email já cadastrado:**
   ```
   POST /auth/register → 409 Conflict
   Mensagem: "Email já cadastrado. Tente fazer login ou recuperar senha."
   ```

2. **Telefone já cadastrado:**
   ```
   POST /auth/register → 409 Conflict
   Mensagem: "Telefone já cadastrado."
   ```

3. **Senha fraca:**
   ```
   POST /auth/register → 400 Bad Request
   Mensagem: "Senha deve ter min 8 caracteres, 1 maiúscula, 1 número"
   ```

4. **OTP inválido/expirado:**
   ```
   POST /auth/verify → 400 Bad Request
   Mensagem: "Código inválido ou expirado. Reenviar código?"
   [Botão: Reenviar SMS]
   ```

5. **Falha no envio de SMS:**
   ```
   POST /auth/register → 201 Created (usuário criado)
   Mas: Flag internalError = true
   Mensagem: "Não conseguimos enviar o SMS. Tente reenviar."
   [Botão: Reenviar SMS]
   ```

**Validações Frontend:**
- Email: formato válido (@, domínio)
- Senha: min 8 chars, 1 uppercase, 1 número
- Telefone: formato brasileiro (+55 XX XXXXX-XXXX)
- Nome: min 2 caracteres

---

### 1.2 Login

**Fluxo Principal:**
```
Usuário              App                    Backend
   |                  |                       |
   |--[Email/Senha]-->|                       |
   |                  |--[POST /auth/login]-->|
   |                  |                       |--[Valida credenciais]
   |                  |                       |--[Verifica deletedAt]
   |                  |                       |--[Gera JWT tokens]
   |                  |<--[200 OK]------------|
   |                  |  {accessToken, refresh, user}
   |                  |                       |
   |<--[Home]---------|                       |
```

**Casos de Erro:**

1. **Credenciais inválidas:**
   ```
   POST /auth/login → 401 Unauthorized
   Mensagem: "Email ou senha incorretos."
   ```

2. **Conta deletada:**
   ```
   POST /auth/login → 403 Forbidden
   Mensagem: "Conta desativada. Deseja reativar?"
   [Botão: Reativar Conta]
   ```

3. **Conta não verificada:**
   ```
   POST /auth/login → 403 Forbidden
   Mensagem: "Verifique seu telefone antes de fazer login."
   [Botão: Reenviar SMS]
   ```

**Rate Limiting:**
- Máximo 5 tentativas a cada 15 minutos
- Após 5 falhas: bloqueio temporário de 30 minutos
- Mensagem: "Muitas tentativas. Tente novamente em 30 minutos."

---

### 1.3 Verificação de WhatsApp (Opcional)

**Fluxo:**
```
Usuário              App                    Backend              WhatsApp API
   |                  |                       |                      |
   |--[Ativa toggle]->|                       |                      |
   |  "Notif WhatsApp"|                       |                      |
   |                  |                       |                      |
   |--[Confirma]----->|--[POST /auth/verify-whatsapp]->|            |
   |                  |  {phone}              |                      |
   |                  |                       |--[Gera OTP]          |
   |                  |                       |--[Envia WhatsApp]--->|
   |                  |                       |                      |--[Mensagem enviada]
   |                  |<--[200 OK]------------|                      |
   |                  |                       |                      |
   |<--[Aguardando]---|                       |                      |
   |  "Código enviado |                       |                      |
   |   via WhatsApp"  |                       |                      |
   |                  |                       |                      |
   |<--[WhatsApp]-----|------------------------|----------------------|
   |  "Seu código:    |                       |                      |
   |   654321"        |                       |                      |
   |                  |                       |                      |
   |--[Digite código]>|                       |                      |
   |                  |--[POST /auth/confirm-whatsapp]->|            |
   |                  |  {phone, code}        |                      |
   |                  |                       |--[Valida OTP]        |
   |                  |                       |--[Atualiza user]     |
   |                  |                       |  whatsappOptIn=true  |
   |                  |<--[200 OK]------------|                      |
   |                  |                       |                      |
   |<--[Confirmação]--|                       |                      |
   |  "✅ WhatsApp    |                       |                      |
   |   verificado"    |                       |                      |
```

---

## 2. Gestão de Grupos

### 2.1 Criar Grupo

**Fluxo:**
```
Usuário              App                    Backend
   |                  |                       |
   |--[Tab Grupos]--->|                       |
   |                  |                       |
   |<--[Lista vazia]--|                       |
   |  "Nenhum grupo   |                       |
   |   ainda"         |                       |
   |  [+ Criar Grupo] |                       |
   |                  |                       |
   |--[Clica + ]----->|                       |
   |                  |                       |
   |<--[Modal]--------|                       |
   |  "Nome do grupo" |                       |
   |  [Input]         |                       |
   |  [Criar]         |                       |
   |                  |                       |
   |--["Família Silva"]>                      |
   |                  |                       |
   |--[Criar]-------->|--[POST /groups]------>|
   |                  |  {name: "Família Silva"}
   |                  |                       |--[Valida limite (5 grupos)]
   |                  |                       |--[Cria grupo]
   |                  |                       |--[Cria GroupMember]
   |                  |                       |  (user=creator, role=ADMIN)
   |                  |<--[201 Created]-------|
   |                  |  {group: {...}, role: ADMIN}
   |                  |                       |
   |<--[Grupo criado]-|                       |
   |  [Tela detalhes  |                       |
   |   do grupo]      |                       |
```

**Validações:**
- Nome: 2-50 caracteres
- Máximo 5 grupos por usuário
- Nome não pode ser vazio ou só espaços

**Casos de Erro:**

1. **Limite de grupos atingido:**
   ```
   POST /groups → 400 Bad Request
   Mensagem: "Você atingiu o limite de 5 grupos. Delete um grupo antes de criar outro."
   ```

---

### 2.2 Convidar Membros

**Fluxo:**
```
Admin                App                    Backend
   |                  |                       |
   |--[Detalhes grupo]>                       |
   |                  |                       |
   |<--[Info grupo]---|                       |
   |  Membros: 1      |                       |
   |  [+ Convidar]    |                       |
   |                  |                       |
   |--[Clica Convidar]>                       |
   |                  |--[POST /groups/:id/invites]->
   |                  |                       |--[Valida permissão ADMIN]
   |                  |                       |--[Gera token único]
   |                  |                       |--[Define expiresAt +3dias]
   |                  |                       |--[Cria Invite]
   |                  |<--[201 Created]-------|
   |                  |  {token, inviteLink, expiresAt}
   |                  |                       |
   |<--[Modal share]--|                       |
   |  "Convide membros"|                     |
   |  Link: pingos://invite/abc123           |
   |  [Copiar link]   |                       |
   |  [Compartilhar]  |                       |
   |                  |                       |
   |--[Compartilhar]->|--[Share API]--------->|
   |                  |  (WhatsApp, SMS, etc) |
```

**Link de Convite:**
```
Deep Link: pingos://invite/{token}
Fallback Web: https://app.pingos.com/invite/{token}

Mensagem sugerida:
"Você foi convidado para o grupo 'Família Silva' no Pingos!
Clique no link para aceitar: https://app.pingos.com/invite/abc123"
```

---

### 2.3 Aceitar Convite

**Cenário A: Usuário já tem conta**
```
Usuário              App                    Backend
   |                  |                       |
   |<--[Link clicado]|                       |
   |  pingos://invite/abc123                 |
   |                  |                       |
   |<--[Modal]--------|                       |
   |  "Você foi convidado"|                   |
   |  Grupo: Família Silva|                   |
   |  [Aceitar] [Recusar]|                    |
   |                  |                       |
   |--[Aceitar]------>|--[POST /invites/:token/accept]->
   |                  |                       |--[Valida token]
   |                  |                       |--[Verifica expiração]
   |                  |                       |--[Verifica se já é membro]
   |                  |                       |--[Verifica limite (5 grupos)]
   |                  |                       |--[Cria GroupMember]
   |                  |                       |  (role=MEMBER)
   |                  |                       |--[Atualiza acceptedAt]
   |                  |<--[200 OK]------------|
   |                  |  {group, role: MEMBER}|
   |                  |                       |
   |<--[Bem-vindo!]---|                       |
   |  "Você entrou no |                       |
   |   grupo Família  |                       |
   |   Silva"         |                       |
   |  [Ver Grupo]     |                       |
```

**Cenário B: Usuário não tem conta**
```
Visitante            App                    Backend
   |                  |                       |
   |<--[Link clicado]|                       |
   |  https://app.pingos.com/invite/abc123  |
   |                  |                       |
   |<--[Modal]--------|                       |
   |  "Você foi convidado"|                   |
   |  Cadastre-se para aceitar               |
   |  [Criar conta]   |                       |
   |                  |                       |
   |--[Criar conta]-->|                       |
   |                  |                       |
   |  [Fluxo de cadastro completo]           |
   |                  |                       |
   |  [Após login bem-sucedido]              |
   |                  |--[POST /invites/:token/accept]->
   |                  |  (automaticamente)    |
   |                  |<--[200 OK]------------|
   |                  |                       |
   |<--[Bem-vindo!]---|                       |
```

**Casos de Erro:**

1. **Token expirado (>3 dias):**
   ```
   POST /invites/:token/accept → 410 Gone
   Mensagem: "Este convite expirou. Solicite um novo convite ao administrador."
   ```

2. **Já é membro do grupo:**
   ```
   POST /invites/:token/accept → 409 Conflict
   Mensagem: "Você já é membro deste grupo."
   ```

3. **Limite de grupos atingido:**
   ```
   POST /invites/:token/accept → 400 Bad Request
   Mensagem: "Você já está em 5 grupos. Saia de um grupo antes de entrar em outro."
   ```

4. **Token inválido:**
   ```
   POST /invites/:token/accept → 404 Not Found
   Mensagem: "Convite não encontrado ou inválido."
   ```

---

## 3. Gestão de Despesas

### 3.1 Criar Despesa Pontual

**Fluxo:**
```
Usuário              App                    Backend
   |                  |                       |
   |--[+ Nova Despesa]>                       |
   |                  |                       |
   |<--[Formulário]---|                       |
   |  Descrição: ___  |                       |
   |  Valor: R$ ___   |                       |
   |  Vencimento: ___ |                       |
   |  Categoria: ___  |                       |
   |  Recorrência:    |                       |
   |    [✓ Única]     |                       |
   |  Link pag: ___   |                       |
   |  [Criar]         |                       |
   |                  |                       |
   |--[Preenche]----->|                       |
   |  "Netflix"       |                       |
   |  R$ 45,90        |                       |
   |  15/06/2024      |                       |
   |  Entretenimento  |                       |
   |  Única           |                       |
   |                  |                       |
   |--[Criar]-------->|--[POST /expenses]---->|
   |                  |  {description, amount,|
   |                  |   dueDate, categoryId,|
   |                  |   groupId, recurrence:|
   |                  |   ONE_TIME}           |
   |                  |                       |--[Valida permissão]
   |                  |                       |--[Cria Expense]
   |                  |                       |  (status=PENDING)
   |                  |<--[201 Created]-------|
   |                  |  {expense: {...}}     |
   |                  |                       |
   |<--[Sucesso]------|                       |
   |  "✅ Despesa     |                       |
   |   criada"        |                       |
   |  [Ver Despesa]   |                       |
```

---

### 3.2 Criar Despesa Recorrente

**Fluxo:**
```
Usuário              App                    Backend
   |                  |                       |
   |--[Formulário]----/                       |
   |  Descrição: "Aluguel"                    |
   |  Valor: R$ 1.500,00                      |
   |  Vencimento: 10/06/2024                  |
   |  Categoria: Moradia                      |
   |  Recorrência: [Mensal ▼]                 |
   |    > Única                               |
   |    > Semanal                             |
   |    > Quinzenal                           |
   |    > [✓ Mensal]                          |
   |    > Anual                               |
   |    > Personalizada                       |
   |  Repetir até: [Indeterminado ▼]         |
   |    > [✓ Indeterminado]                   |
   |    > Até data específica                 |
   |    > X vezes                             |
   |                  |                       |
   |--[Criar]-------->|--[POST /expenses]---->|
   |                  |  {recurrence: MONTHLY,|
   |                  |   endDate: null}      |
   |                  |                       |
   |                  |                       |--[Cria despesa original]
   |                  |                       |--[Gera 12 instâncias futuras]
   |                  |                       |  (próximos 12 meses)
   |                  |                       |  metadata: {
   |                  |                       |    originalExpenseId,
   |                  |                       |    installment: 1..12
   |                  |                       |  }
   |                  |<--[201 Created]-------|
   |                  |  {expense: {...},     |
   |                  |   instancesCreated: 12}
   |                  |                       |
   |<--[Sucesso]------|                       |
   |  "✅ Despesa recorrente criada"          |
   |  "12 próximas parcelas geradas"          |
```

**Instâncias Criadas (Exemplo):**
```
Original: 10/06/2024 (installment: 0)
Instância 1: 10/07/2024 (installment: 1)
Instância 2: 10/08/2024 (installment: 2)
...
Instância 12: 10/06/2025 (installment: 12)

Todas com:
- status: PENDING
- metadata.originalExpenseId: "uuid-original"
- Mesmos valores: description, amount, category
```

**Recorrência Personalizada:**
```
Usuário seleciona: "Personalizada"
App exibe campo adicional: "Repetir a cada ___ dias"

Exemplo: A cada 15 dias
- customDays: 15
- Sistema cria instâncias: +15d, +30d, +45d, +60d...
```

---

### 3.3 Confirmar Pagamento (via App)

**Fluxo:**
```
Usuário              App                    Backend
   |                  |                       |
   |--[Lista despesas]>                       |
   |                  |                       |
   |<--[Despesa card]-|                       |
   |  💳 Netflix      |                       |
   |  R$ 45,90        |                       |
   |  Vence: 15/06    |                       |
   |  [PAGAR]         |                       |
   |                  |                       |
   |--[Clica PAGAR]-->|                       |
   |                  |                       |
   |<--[Modal confirm]|                       |
   |  "Confirmar pag? |                       |
   |  Netflix - R$ 45,90"                     |
   |  [Confirmar] [Cancelar]                  |
   |                  |                       |
   |--[Confirmar]---->|--[POST /expenses/:id/pay]->
   |                  |                       |--[Valida membro do grupo]
   |                  |                       |--[Valida status=PENDING]
   |                  |                       |--[Cria Payment]
   |                  |                       |  (method=APP)
   |                  |                       |--[Atualiza Expense]
   |                  |                       |  (status=PAID)
   |                  |                       |--[Cria Notification]
   |                  |                       |  (PAYMENT_CONFIRMED)
   |                  |<--[200 OK]------------|
   |                  |  {payment, expense}   |
   |                  |                       |
   |<--[Sucesso]------|                       |
   |  "✅ Pagamento   |                       |
   |   confirmado!"   |                       |
```

**Pagamento Parcial (Feature Futura):**
```
Modal: "Confirmar pagamento"
Netflix - R$ 45,90

[ ] Pagamento total (R$ 45,90)
[✓] Pagamento parcial
    Valor: R$ [20,00]

[Confirmar]

Backend:
- Cria Payment (amount=20.00)
- Soma de payments < expense.amount
- Status permanece PENDING
- Exibe na UI: "Pago: R$ 20,00 / R$ 45,90"
```

---

### 3.4 Editar Despesa Recorrente

**Cenário A: Editar apenas uma instância**
```
Usuário              App                    Backend
   |                  |                       |
   |--[Detalhes despesa]>                     |
   |  Aluguel - 10/07/2024                    |
   |  [Editar]        |                       |
   |                  |                       |
   |<--[Formulário]---|                       |
   |  Valor: R$ 1.500 → R$ 1.600              |
   |  [ ] Aplicar às próximas também          |
   |  [Salvar]        |                       |
   |                  |                       |
   |--[Salvar]------->|--[PUT /expenses/:id]->|
   |                  |  {amount: 1600,       |
   |                  |   applyToFuture: false}
   |                  |                       |--[Atualiza apenas esta]
   |                  |<--[200 OK]------------|
   |                  |                       |
   |<--[Atualizado]---|                       |
```

**Cenário B: Aplicar a todas as instâncias futuras**
```
Usuário              App                    Backend
   |                  |                       |
   |  [✓] Aplicar às próximas também          |
   |                  |                       |
   |--[Salvar]------->|--[PUT /expenses/:id]->|
   |                  |  {amount: 1600,       |
   |                  |   applyToFuture: true}|
   |                  |                       |--[Localiza originalExpenseId]
   |                  |                       |--[Atualiza todas com:]
   |                  |                       |  - dueDate >= hoje
   |                  |                       |  - status = PENDING
   |                  |                       |  - originalExpenseId = X
   |                  |<--[200 OK]------------|
   |                  |  {updated: 8}         |
   |                  |                       |
   |<--[Atualizado]---|                       |
   |  "8 parcelas     |                       |
   |   atualizadas"   |                       |
```

**Regras:**
- Não pode editar despesas já pagas (status=PAID)
- Não pode editar despesas de grupos onde não é membro
- MEMBERs podem editar apenas despesas que criaram
- ADMINs podem editar qualquer despesa do grupo

---

## 4. Sistema de Notificações via WhatsApp

### 4.1 Notificação de Vencimento (Automática)

**Fluxo (Cron Job Diário):**
```
Cron Scheduler       Backend                PostgreSQL           WhatsApp API        User
      |                |                       |                      |              |
      |--[09:00 BRT]-->|                       |                      |              |
      |                |--[Query despesas]---->|                      |              |
      |                |  WHERE status=PENDING |                      |              |
      |                |  AND dueDate = today+3|                      |              |
      |                |<--[Resultados]--------|                      |              |
      |                |  [{expense1}, ...]    |                      |              |
      |                |                       |                      |              |
      |  [Para cada despesa]                   |                      |              |
      |                |--[Busca membros]----->|                      |              |
      |                |  WHERE groupId=X      |                      |              |
      |                |  AND whatsappOptIn=true                      |              |
      |                |<--[Membros]-----------|                      |              |
      |                |                       |                      |              |
      |  [Para cada membro com WhatsApp]       |                      |              |
      |                |--[Gera código único]  |                      |              |
      |                |  code = "A7F9"        |                      |              |
      |                |--[Salva em metadata]->|                      |              |
      |                |                       |                      |              |
      |                |--[Envia mensagem]-----|---------------------->|              |
      |                |  Template: DUE_REMINDER                       |              |
      |                |  Params: {description,|                      |              |
      |                |           dueDate,    |                      |              |
      |                |           amount,     |                      |              |
      |                |           code,       |                      |              |
      |                |           groupName}  |                      |              |
      |                |                       |                      |--[SMS]------>|
      |                |                       |                      |              |
      |                |<--[Message ID]--------|----------------------|              |
      |                |  {id: "wamid.xxx"}    |                      |              |
      |                |                       |                      |              |
      |                |--[Cria Notification]->|                      |              |
      |                |  {type: DUE_REMINDER, |                      |              |
      |                |   whatsappId: "wamid"}|                      |              |
```

**Mensagem Recebida pelo Usuário:**
```
💳 *Netflix*

📅 Vencimento: 15/06/2024
💰 Valor: R$ 45,90

Para confirmar o pagamento, responda:
*PAGO-A7F9*

🏠 Grupo: Família Silva
```

**Timing Configurável:**
```sql
-- Query considera settings de cada usuário
SELECT e.* FROM expenses e
JOIN group_members gm ON e.groupId = gm.groupId
JOIN users u ON gm.userId = u.id
JOIN notification_settings ns ON u.id = ns.userId
WHERE e.status = 'PENDING'
  AND e.dueDate = CURRENT_DATE + INTERVAL '1 day' * ns.daysBeforeDue
  AND u.whatsappOptIn = true
  AND e.deletedAt IS NULL
```

---

### 4.2 Confirmação de Pagamento via WhatsApp

**Fluxo:**
```
User                 WhatsApp               Backend                PostgreSQL
  |                     |                      |                       |
  |<--[Notificação]-----|                      |                       |
  |  (ver 4.1)          |                      |                       |
  |                     |                      |                       |
  |--[Responde]-------->|                      |                       |
  |  "PAGO-A7F9"        |                      |                       |
  |                     |                      |                       |
  |                     |--[Webhook POST]----->|                       |
  |                     |  /webhooks/whatsapp  |                       |
  |                     |  {from: "+5511999...",                       |
  |                     |   text: "PAGO-A7F9"} |                       |
  |                     |                      |                       |
  |                     |                      |--[Parse mensagem]     |
  |                     |                      |  regex: /PAGO-(\w{4})/|
  |                     |                      |  code = "A7F9"        |
  |                     |                      |                       |
  |                     |                      |--[Busca usuário]----->|
  |                     |                      |  WHERE phone="+5511..."
  |                     |                      |<--[User]--------------|
  |                     |                      |                       |
  |                     |                      |--[Busca despesa]----->|
  |                     |                      |  WHERE metadata->>'code'='A7F9'
  |                     |                      |<--[Expense]-----------|
  |                     |                      |                       |
  |                     |                      |--[Valida membro]----->|
  |                     |                      |  user ∈ group?        |
  |                     |                      |<--[true]--------------|
  |                     |                      |                       |
  |                     |                      |--[Cria Payment]------>|
  |                     |                      |  {method: WHATSAPP}   |
  |                     |                      |                       |
  |                     |                      |--[Atualiza Expense]-->|
  |                     |                      |  {status: PAID}       |
  |                     |                      |                       |
  |                     |<--[Envia confirmação]|                       |
  |<--[WhatsApp]--------|                      |                       |
  |  "✅ *Pagamento confirmado!*              |                       |
  |                     |                       |                      |
  |   Netflix - R$ 45,90|                       |                      |
  |                     |                       |                      |
  |   Obrigado, João!"  |                       |                      |
```

**Casos de Ambiguidade:**

**Cenário: Código Inválido + Múltiplas Despesas Pendentes**
```
User: "PAGO-XXXX" (código inválido)

Backend:
1. Busca despesa por código → Não encontrado
2. Busca despesas pendentes do usuário

Response:
"❓ Código inválido. Suas contas pendentes:

1. Netflix - R$ 45,90
   Vence: 15/06/2024
   Código: PAGO-A7F9

2. Spotify - R$ 19,90
   Vence: 18/06/2024
   Código: PAGO-B3K1

3. Luz - R$ 250,00
   Vence: 20/06/2024
   Código: PAGO-C9M5

Responda com o código correto."
```

**Cenário: Nenhuma Despesa Pendente**
```
User: "PAGO-A7F9"

Backend:
1. Busca despesa → Não encontrado (já foi paga ou deletada)
2. Busca despesas pendentes → Lista vazia

Response:
"✅ Você não tem contas pendentes no momento!"
```

---

### 4.3 Notificações de Atraso

**Primeira Notificação (1 dia após vencimento):**
```
Cron: 09:00 BRT (diário)

Query:
SELECT * FROM expenses
WHERE status = 'OVERDUE'
  AND dueDate = CURRENT_DATE - INTERVAL '1 day'
  AND NOT EXISTS (
    SELECT 1 FROM notifications
    WHERE expenseId = expenses.id
      AND type = 'OVERDUE_ALERT'
      AND sentAt > CURRENT_DATE - INTERVAL '1 day'
  )

Mensagem:
⚠️ *Conta vencida*

💳 Netflix
📅 Venceu em: 15/06/2024 (ontem)
💰 Valor: R$ 45,90

Por favor, confirme o pagamento:
*PAGO-A7F9*

🏠 Grupo: Família Silva
```

**Segunda Notificação (3 dias após vencimento):**
```
Query:
WHERE dueDate = CURRENT_DATE - INTERVAL '3 days'

Mensagem:
🚨 *Atenção: Conta atrasada*

💳 Netflix
📅 Venceu em: 15/06/2024 (há 3 dias)
💰 Valor: R$ 45,90

Confirme o pagamento urgente:
*PAGO-A7F9*

🏠 Grupo: Família Silva
```

**Status Management:**
```typescript
// Cron job diário (após enviar notificações)

async updateOverdueExpenses() {
  await this.prisma.expense.updateMany({
    where: {
      status: 'PENDING',
      dueDate: {
        lt: new Date(), // Vencimento no passado
      },
    },
    data: {
      status: 'OVERDUE',
    },
  });
}
```

---

## 5. Relatórios

### 5.1 Dashboard Consolidado

**Fluxo:**
```
User                 App                    Backend
  |                   |                       |
  |--[Tab Início]---->|                       |
  |                   |                       |
  |--[Seleciona grupo]|                       |
  |  "Família Silva"  |                       |
  |                   |                       |
  |--[Seleciona mês]->|                       |
  |  "Junho 2024"     |                       |
  |                   |                       |
  |                   |--[GET /reports/dashboard]->
  |                   |  ?groupId=X&month=2024-06
  |                   |                       |
  |                   |<--[200 OK]------------|
  |                   |  {summary: {          |
  |                   |    totalPlanned: 2500,|
  |                   |    totalPaid: 1800,   |
  |                   |    totalPending: 700, |
  |                   |    overdueCount: 3    |
  |                   |   },                  |
  |                   |   byCategory: [...],  |
  |                   |   byMember: [...],    |
  |                   |   recentExpenses: [...]}
  |                   |                       |
  |<--[Dashboard]-----|                       |
  |  [Cards de resumo]|                       |
  |  [Mini gráfico]   |                       |
  |  [Próximas contas]|                       |
```

**Query Otimizada (Backend):**
```typescript
async getDashboard(groupId: string, month: string) {
  const [year, monthNum] = month.split('-').map(Number);
  const startDate = new Date(year, monthNum - 1, 1);
  const endDate = new Date(year, monthNum, 0); // Último dia do mês

  // 1. Totais consolidados
  const summary = await this.prisma.expense.aggregate({
    where: {
      groupId,
      dueDate: { gte: startDate, lte: endDate },
      deletedAt: null,
    },
    _sum: { amount: true },
    _count: { _all: true },
  });

  // 2. Total pago (soma de payments)
  const paidAmount = await this.prisma.payment.aggregate({
    where: {
      expense: {
        groupId,
        dueDate: { gte: startDate, lte: endDate },
      },
    },
    _sum: { amount: true },
  });

  // 3. Por categoria
  const byCategory = await this.prisma.expense.groupBy({
    by: ['categoryId'],
    where: {
      groupId,
      dueDate: { gte: startDate, lte: endDate },
      deletedAt: null,
    },
    _sum: { amount: true },
  });

  // 4. Por membro (pagamentos realizados)
  const byMember = await this.prisma.payment.groupBy({
    by: ['paidById'],
    where: {
      expense: {
        groupId,
        dueDate: { gte: startDate, lte: endDate },
      },
    },
    _sum: { amount: true },
    _count: { _all: true },
  });

  return {
    summary: {
      totalPlanned: summary._sum.amount || 0,
      totalPaid: paidAmount._sum.amount || 0,
      totalPending: (summary._sum.amount || 0) - (paidAmount._sum.amount || 0),
      overdueCount: await this.countOverdue(groupId),
    },
    byCategory,
    byMember,
  };
}
```

---

### 5.2 Gráfico de Pizza (Categorias)

**Fluxo:**
```
User → [Tab Relatórios] → [Gráfico por Categoria]

GET /reports/by-category?groupId=X&period=month

Response:
{
  categories: [
    {
      name: "Alimentação",
      amount: 800,
      percentage: 32,
      color: "#FF6384"
    },
    {
      name: "Transporte",
      amount: 500,
      percentage: 20,
      color: "#36A2EB"
    },
    ...
  ],
  chartData: {
    labels: ["Alimentação", "Transporte", ...],
    values: [800, 500, ...],
    colors: ["#FF6384", "#36A2EB", ...]
  }
}

Frontend (React Native):
<PieChart
  data={chartData.values.map((value, i) => ({
    value,
    label: chartData.labels[i],
    color: chartData.colors[i]
  }))}
  radius={100}
  innerRadius={50} // Donut chart
/>
```

---

### 5.3 Gráfico de Linhas (Tendência)

**Fluxo:**
```
GET /reports/trend?groupId=X&months=6

Response:
{
  months: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"],
  planned: [2000, 2200, 2100, 2500, 2300, 2500],
  actual: [1800, 2000, 1950, 2300, 2100, 1800],
  chartData: {
    labels: ["Jan", "Fev", ...],
    datasets: [
      {
        label: "Planejado",
        data: [2000, 2200, ...],
        color: "#4CAF50"
      },
      {
        label: "Realizado",
        data: [1800, 2000, ...],
        color: "#2196F3"
      }
    ]
  }
}

Frontend:
<LineChart
  data={chartData}
  width={screenWidth - 32}
  height={220}
  chartConfig={{
    backgroundColor: "#fff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`
  }}
  bezier // Curvas suaves
/>
```

---

## 6. Configurações

### 6.1 Configurar Notificações

**Fluxo:**
```
User → [Tab Perfil] → [Configurações de Notificação]

GET /settings/notifications

Response:
{
  daysBeforeDue: 3,
  firstOverdueAlert: 1,
  secondOverdueAlert: 3,
  whatsappEnabled: true,
  pushEnabled: false
}

Usuário ajusta:
- Slider "Lembrete antes": 3 → 5 dias
- Slider "1º alerta atraso": 1 → 2 dias

PUT /settings/notifications
{
  daysBeforeDue: 5,
  firstOverdueAlert: 2
}

Response: 200 OK
{
  ...updated settings
}

Toast: "✅ Configurações atualizadas"
```

---

## 7. Casos de Erro e Edge Cases

### 7.1 Timeout de Requisição
```
App → Backend (5s) → Timeout

Toast: "⚠️ Tempo esgotado. Tente novamente."
Retry Button: [Tentar Novamente]
```

### 7.2 Sem Conexão Internet
```
App detecta offline

Alert: "📡 Sem conexão com a internet.
        Algumas funcionalidades estão limitadas."

Estratégia:
- Cached data ainda visível
- Ações que requerem backend ficam desabilitadas
- Queue de ações para sincronizar quando online (futuro)
```

### 7.3 Versão Desatualizada do App
```
GET /api/version → { minVersion: "2.0.0", current: "2.1.0" }

App version: 1.9.0 < minVersion

Modal bloqueante:
"Nova versão disponível
Este app precisa ser atualizado para continuar funcionando.

[Atualizar Agora]"

Redirect: App Store / Play Store
```

### 7.4 Manutenção Programada
```
GET /api/health → 503 Service Unavailable

Response:
{
  maintenance: true,
  message: "Sistema em manutenção até 14:00",
  estimatedEnd: "2024-06-15T14:00:00Z"
}

Full-screen message:
"🔧 Manutenção Programada
Voltamos às 14:00.
Obrigado pela compreensão!"
```

---

## 8. Performance e Otimizações

### 8.1 Paginação de Listas

**Despesas (Infinite Scroll):**
```
GET /expenses?groupId=X&page=1&limit=20

Response:
{
  data: [...20 expenses],
  pagination: {
    page: 1,
    limit: 20,
    total: 150,
    hasMore: true
  }
}

Frontend:
<FlatList
  data={expenses}
  onEndReached={loadMore} // Carrega próxima página
  onEndReachedThreshold={0.5}
/>
```

### 8.2 Cache de Relatórios

```typescript
// Backend (Redis ou in-memory)
async getDashboard(groupId: string, month: string) {
  const cacheKey = `dashboard:${groupId}:${month}`;

  // Tentar cache
  const cached = await this.cache.get(cacheKey);
  if (cached) return cached;

  // Calcular
  const data = await this.calculateDashboard(groupId, month);

  // Cachear por 1 hora
  await this.cache.set(cacheKey, data, 3600);

  return data;
}
```

### 8.3 Debounce de Busca

```tsx
// Frontend (Search input)
const [searchTerm, setSearchTerm] = useState('');

const debouncedSearch = useMemo(
  () => debounce((term: string) => {
    fetchExpenses({ search: term });
  }, 500),
  []
);

<Input
  placeholder="Buscar despesas..."
  onChangeText={(text) => {
    setSearchTerm(text);
    debouncedSearch(text);
  }}
/>
```

---

*Este documento será atualizado conforme novos fluxos forem implementados.*

**Última atualização:** 2025-10-28
