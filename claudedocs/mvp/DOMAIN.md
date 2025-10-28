# 🎯 Pingos MVP - Domain Models

## Overview

Este documento descreve os modelos de domínio centrais e regras de negócio do sistema Pingos, seguindo os princípios de Domain-Driven Design (DDD).

## 🏗️ Domain Structure

```
Core Domain
├── Identity & Access Management (Primary)
├── Group Management (Primary)
├── Expense Management (Primary)
└── Category Management (Supporting)
```

## 👤 User Aggregate

O agregado central para gerenciamento de identidade e acesso dos usuários.

### User Entity

```typescript
export class User extends AggregateRoot {
  user_id: UserId
  name: string
  email: Email
  password: Password
  is_email_verified: boolean
  email_verification_token?: string
  email_verification_expires?: Date
  password_reset_token?: string
  password_reset_expires?: Date
  created_at: Date
  updated_at: Date
}
```

### Business Rules

#### User Creation Rules

- **Name**: Obrigatório, mínimo 2 caracteres, máximo 100 caracteres
- **Email**: Obrigatório, formato válido, único no sistema
- **Password**: Obrigatório, mínimo 8 caracteres, pelo menos 1 maiúscula, 1 minúscula, 1 número
- **Email Verification**: Usuário criado como não verificado por padrão
- **Verification Token**: Gerado automaticamente, válido por 24 horas

#### Email Verification Rules

- Token deve ser único e criptograficamente seguro
- Token expira em 24 horas após geração
- Apenas um token ativo por usuário
- Após verificação, token é invalidado

#### Password Reset Rules

- Token válido por 1 hora
- Token deve ser único e criptograficamente seguro
- Usuário deve estar com email verificado para resetar senha
- Após reset, todos os refresh tokens são invalidados

### Value Objects

#### Email

```typescript
export class Email extends ValueObject {
  private readonly value: string

  constructor(email: string) {
    this.validateFormat(email)
    this.value = email.toLowerCase()
  }

  private validateFormat(email: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      throw new InvalidEmailError(email)
    }
  }

  static create(email: string): Either<Email, ValidationError>
}
```

**Validation Rules**:

- Formato RFC 5322 simplificado
- Converte para lowercase automaticamente
- Máximo 255 caracteres
- Não permite espaços em branco

#### Password

```typescript
export class Password extends ValueObject {
  private readonly hashedValue: string

  constructor(plainPassword: string) {
    this.validateStrength(plainPassword)
    this.hashedValue = this.hash(plainPassword)
  }

  private validateStrength(password: string): void {
    // Minimum 8 characters, 1 uppercase, 1 lowercase, 1 number
  }

  private hash(password: string): string {
    // bcrypt with salt rounds 12
  }

  compare(plainPassword: string): boolean {
    // bcrypt compare
  }

  static create(password: string): Either<Password, ValidationError>
}
```

**Security Rules**:

- Mínimo 8 caracteres
- Pelo menos 1 letra maiúscula
- Pelo menos 1 letra minúscula
- Pelo menos 1 número
- Hash com bcrypt (12 rounds)
- Nunca expor senha em texto plano

### Domain Events

#### UserRegisteredEvent

```typescript
export class UserRegisteredEvent extends DomainEvent {
  aggregate_id: UserId
  email: string
  verification_token: string
  occurred_on: Date

  constructor(aggregate: User) {
    super()
    this.aggregate_id = aggregate.user_id
    this.email = aggregate.email.value
    this.verification_token = aggregate.email_verification_token
    this.occurred_on = new Date()
  }
}
```

#### UserEmailVerifiedEvent

```typescript
export class UserEmailVerifiedEvent extends DomainEvent {
  aggregate_id: UserId
  email: string
  occurred_on: Date
}
```

#### UserPasswordResetRequestedEvent

```typescript
export class UserPasswordResetRequestedEvent extends DomainEvent {
  aggregate_id: UserId
  email: string
  reset_token: string
  occurred_on: Date
}
```

## 👥 Group Aggregate

Representa grupos compartilhados de gestão financeira.

### Group Entity

```typescript
export class Group extends AggregateRoot {
  group_id: GroupId
  name: string
  description: string | null
  owner_id: UserId
  members: Map<string, GroupMember>
  invite_token?: InviteToken
  is_active: boolean
  created_at: Date
  updated_at: Date
}
```

### GroupMember Value Object

```typescript
export class GroupMember extends ValueObject {
  user_id: UserId
  role: GroupRole
  joined_at: Date

  canManageExpenses(): boolean {
    return this.role === GroupRole.ADMIN || this.role === GroupRole.MEMBER
  }

  canInviteMembers(): boolean {
    return this.role === GroupRole.ADMIN
  }

  canRemoveMembers(): boolean {
    return this.role === GroupRole.ADMIN
  }
}
```

### Group Roles

```typescript
export enum GroupRole {
  ADMIN = 'ADMIN',     // Dono ou co-administrador
  MEMBER = 'MEMBER',   // Membro com permissão de adicionar despesas
  VIEWER = 'VIEWER'    // Apenas visualiza, não pode modificar
}
```

### Business Rules

#### Group Creation Rules

- **Name**: Obrigatório, mínimo 3 caracteres, máximo 50 caracteres
- **Description**: Opcional, máximo 200 caracteres
- **Owner**: Usuário criador automaticamente definido como ADMIN
- **Members**: Owner é o primeiro membro automaticamente
- **Invite Token**: Gerado automaticamente na criação, válido por 7 dias

#### Group Member Rules

- Usuário pode participar de no máximo 5 grupos simultaneamente
- Cada grupo pode ter no máximo 10 membros
- Owner não pode sair do grupo (deve transferir ownership ou deletar)
- Pelo menos um ADMIN deve sempre existir
- ADMIN pode promover MEMBER para ADMIN
- ADMIN pode rebaixar outro ADMIN para MEMBER (se houver mais de 1 ADMIN)

#### Group Deletion Rules

- Apenas owner pode deletar grupo
- Soft delete (is_active = false)
- Todas as despesas associadas são mantidas mas marcadas como arquivadas
- Membros são removidos automaticamente

### Value Objects

#### InviteToken

```typescript
export class InviteToken extends ValueObject {
  token: string
  expires_at: Date
  max_uses: number
  current_uses: number

  isValid(): boolean {
    return this.expires_at > new Date() &&
           this.current_uses < this.max_uses
  }

  incrementUses(): void {
    if (!this.isValid()) {
      throw new InvalidInviteTokenError()
    }
    this.current_uses++
  }

  static create(daysValid: number = 7, maxUses: number = 10): InviteToken
}
```

**Token Rules**:

- 32 caracteres aleatórios criptograficamente seguros
- Válido por 7 dias por padrão
- Máximo 10 usos por padrão
- Pode ser regenerado a qualquer momento pelo ADMIN

### Domain Events

#### GroupCreatedEvent

```typescript
export class GroupCreatedEvent extends DomainEvent {
  aggregate_id: GroupId
  owner_id: UserId
  name: string
  occurred_on: Date
}
```

#### MemberAddedEvent

```typescript
export class MemberAddedEvent extends DomainEvent {
  aggregate_id: GroupId
  user_id: UserId
  role: GroupRole
  invited_by: UserId
  occurred_on: Date
}
```

#### MemberRemovedEvent

```typescript
export class MemberRemovedEvent extends DomainEvent {
  aggregate_id: GroupId
  user_id: UserId
  removed_by: UserId
  occurred_on: Date
}
```

## 💰 Expense Aggregate

Representa despesas individuais ou recorrentes do grupo.

### Expense Entity

```typescript
export class Expense extends AggregateRoot {
  expense_id: ExpenseId
  group_id: GroupId
  category_id: CategoryId
  created_by: UserId

  description: string
  amount: Money
  expense_date: Date

  is_recurrent: boolean
  recurrence_pattern?: RecurrencePattern
  parent_expense_id?: ExpenseId // Para despesas geradas de recorrência

  is_paid: boolean
  paid_by?: UserId
  paid_at?: Date
  payment_proof_url?: string

  is_archived: boolean
  created_at: Date
  updated_at: Date
}
```

### Business Rules

#### Expense Creation Rules

- **Description**: Obrigatório, mínimo 3 caracteres, máximo 100 caracteres
- **Amount**: Obrigatório, valor positivo, máximo 2 casas decimais
- **Expense Date**: Obrigatório, não pode ser superior a 1 ano no futuro
- **Category**: Obrigatório, categoria deve estar ativa
- **Group**: Obrigatório, usuário deve ser membro do grupo
- **Creator Permission**: Usuário deve ter role ADMIN ou MEMBER

#### Recurrence Rules

- Apenas despesas não pagas podem se tornar recorrentes
- Padrões suportados: Diário, Semanal, Quinzenal, Mensal, Anual
- Data final de recorrência é opcional (pode ser infinita)
- Recorrências geram despesas filhas automaticamente
- Despesas filhas mantêm referência ao parent_expense_id

#### Payment Rules

- Apenas membros ADMIN ou MEMBER podem confirmar pagamento
- Paid_by pode ser diferente de created_by
- Uma vez paga, despesa não pode ser editada (apenas arquivada)
- Payment proof é opcional mas recomendado
- Pagamento de despesa recorrente não afeta outras instâncias

#### Deletion Rules

- Soft delete (is_archived = true)
- Apenas criador ou ADMIN podem arquivar
- Despesas pagas não podem ser deletadas, apenas arquivadas
- Arquivar despesa recorrente pai não arquiva as filhas

### Value Objects

#### Money

```typescript
export class Money extends ValueObject {
  amount: number // Armazenado em centavos para evitar problemas de precisão
  currency: string

  constructor(amount: number, currency: string = 'BRL') {
    this.validateAmount(amount)
    this.amount = Math.round(amount * 100) // Converte para centavos
    this.currency = currency
  }

  private validateAmount(amount: number): void {
    if (amount < 0) {
      throw new InvalidAmountError('Amount must be positive')
    }
    if (amount > 999999.99) {
      throw new InvalidAmountError('Amount exceeds maximum')
    }
  }

  toDecimal(): number {
    return this.amount / 100
  }

  add(other: Money): Money {
    this.validateSameCurrency(other)
    return new Money((this.amount + other.amount) / 100, this.currency)
  }

  static create(amount: number, currency?: string): Either<Money, ValidationError>
}
```

**Money Rules**:

- Sempre armazenado em centavos (inteiro)
- Suporta apenas BRL no MVP
- Valor mínimo: R$ 0,01
- Valor máximo: R$ 999.999,99
- Operações aritméticas seguras

#### RecurrencePattern

```typescript
export class RecurrencePattern extends ValueObject {
  frequency: RecurrenceFrequency
  interval: number // Ex: a cada 2 semanas
  start_date: Date
  end_date?: Date
  occurrences_count?: number

  constructor(
    frequency: RecurrenceFrequency,
    interval: number,
    start_date: Date,
    end_date?: Date,
    occurrences_count?: number
  ) {
    this.validatePattern(frequency, interval, start_date, end_date)
    this.frequency = frequency
    this.interval = interval
    this.start_date = start_date
    this.end_date = end_date
    this.occurrences_count = occurrences_count
  }

  getNextOccurrence(currentDate: Date): Date | null {
    // Calcula próxima ocorrência baseado na frequência
  }

  isActive(referenceDate: Date): boolean {
    if (this.end_date && referenceDate > this.end_date) {
      return false
    }
    return true
  }

  static create(props: RecurrencePatternProps): Either<RecurrencePattern, ValidationError>
}
```

**Recurrence Frequency**:

```typescript
export enum RecurrenceFrequency {
  DAILY = 'DAILY',           // Diário
  WEEKLY = 'WEEKLY',         // Semanal
  BIWEEKLY = 'BIWEEKLY',     // Quinzenal
  MONTHLY = 'MONTHLY',       // Mensal
  YEARLY = 'YEARLY'          // Anual
}
```

**Pattern Rules**:

- Interval deve ser >= 1
- Se end_date especificada, deve ser > start_date
- Ou end_date OU occurrences_count, não ambos
- Start_date não pode ser no passado (>30 dias)

### Domain Events

#### ExpenseCreatedEvent

```typescript
export class ExpenseCreatedEvent extends DomainEvent {
  aggregate_id: ExpenseId
  group_id: GroupId
  created_by: UserId
  amount: number
  is_recurrent: boolean
  occurred_on: Date
}
```

#### ExpensePaidEvent

```typescript
export class ExpensePaidEvent extends DomainEvent {
  aggregate_id: ExpenseId
  group_id: GroupId
  paid_by: UserId
  amount: number
  occurred_on: Date
}
```

#### RecurrentExpenseGeneratedEvent

```typescript
export class RecurrentExpenseGeneratedEvent extends DomainEvent {
  parent_expense_id: ExpenseId
  generated_expense_id: ExpenseId
  group_id: GroupId
  occurrence_date: Date
  occurred_on: Date
}
```

## 📂 Category Aggregate

Representa categorização de despesas para organização.

### Category Entity

```typescript
export class Category extends AggregateRoot {
  category_id: CategoryId
  name: string
  icon: string
  color: string
  is_active: boolean
  created_at: Date
}
```

### Business Rules

#### Category Creation Rules

- **Name**: Obrigatório, mínimo 3 caracteres, máximo 30 caracteres, único
- **Icon**: Obrigatório, formato emoji ou código de ícone
- **Color**: Obrigatório, formato hex (#RRGGBB)
- **Is Active**: Boolean flag para soft deletion

#### Default Categories

Sistema vem com categorias pré-criadas:

- 🏠 Moradia (#3B82F6)
- 🍔 Alimentação (#EF4444)
- 🚗 Transporte (#10B981)
- ⚕️ Saúde (#8B5CF6)
- 📚 Educação (#F59E0B)
- 🎮 Lazer (#EC4899)
- 💼 Trabalho (#6366F1)
- 🛒 Compras (#14B8A6)
- 💸 Outros (#6B7280)

#### Category Deletion Rules

- Categorias com despesas associadas não podem ser deletadas (hard delete)
- Soft deletion (is_active = false) é preferida
- Hard deletion apenas se nenhuma referência existir
- Categorias padrão não podem ser deletadas

### Domain Events

#### CategoryCreatedEvent

```typescript
export class CategoryCreatedEvent extends DomainEvent {
  aggregate_id: CategoryId
  name: string
  occurred_on: Date
}
```

## 🔄 Domain Services

### Expense Generation Service

```typescript
export class ExpenseGenerationService {
  generateRecurrentExpenses(
    parentExpense: Expense,
    fromDate: Date,
    toDate: Date
  ): Expense[] {
    // Gera instâncias de despesas recorrentes
    // Baseado no padrão de recorrência
    // Respeitando end_date e occurrences_count
  }
}
```

### Group Permission Service

```typescript
export class GroupPermissionService {
  canUserAccessGroup(user: User, group: Group): boolean {
    return group.members.has(user.user_id.value)
  }

  canUserManageExpenses(user: User, group: Group): boolean {
    const member = group.members.get(user.user_id.value)
    return member?.canManageExpenses() ?? false
  }

  canUserInviteMembers(user: User, group: Group): boolean {
    const member = group.members.get(user.user_id.value)
    return member?.canInviteMembers() ?? false
  }

  canUserRemoveMembers(user: User, group: Group): boolean {
    const member = group.members.get(user.user_id.value)
    return member?.canRemoveMembers() ?? false
  }
}
```

### User Validation Service

```typescript
export class UserValidationService {
  canUserJoinAnotherGroup(user: User): boolean {
    // Verifica limite de 5 grupos
  }

  canGroupAcceptNewMember(group: Group): boolean {
    // Verifica limite de 10 membros
  }
}
```

## 📊 Repository Interfaces

### User Repository

```typescript
export interface IUserRepository {
  insert(user: User): Promise<void>
  findById(id: UserId): Promise<User | null>
  findByEmail(email: Email): Promise<User | null>
  findByVerificationToken(token: string): Promise<User | null>
  findByResetToken(token: string): Promise<User | null>
  update(user: User): Promise<void>
  delete(id: UserId): Promise<void>
}
```

### Group Repository

```typescript
export interface IGroupRepository {
  insert(group: Group): Promise<void>
  findById(id: GroupId): Promise<Group | null>
  findByUserId(userId: UserId): Promise<Group[]>
  findByInviteToken(token: string): Promise<Group | null>
  update(group: Group): Promise<void>
  delete(id: GroupId): Promise<void>
}
```

### Expense Repository

```typescript
export interface IExpenseRepository {
  insert(expense: Expense): Promise<void>
  findById(id: ExpenseId): Promise<Expense | null>
  findByGroupId(
    groupId: GroupId,
    searchParams: ExpenseSearchParams
  ): Promise<ExpenseSearchResult>
  findRecurrentExpenses(groupId: GroupId): Promise<Expense[]>
  update(expense: Expense): Promise<void>
  delete(id: ExpenseId): Promise<void>
}
```

### Search Parameters

```typescript
export type ExpenseSearchParams = {
  page?: number
  per_page?: number
  sort?: 'date' | 'amount' | 'created_at'
  sort_dir?: 'asc' | 'desc'
  category_id?: CategoryId
  is_paid?: boolean
  is_recurrent?: boolean
  date_from?: Date
  date_to?: Date
}

export type ExpenseSearchResult = {
  items: Expense[]
  total: number
  current_page: number
  per_page: number
  last_page: number
}
```

### Category Repository

```typescript
export interface ICategoryRepository {
  insert(category: Category): Promise<void>
  findById(id: CategoryId): Promise<Category | null>
  findAll(): Promise<Category[]>
  findActive(): Promise<Category[]>
  update(category: Category): Promise<void>
  delete(id: CategoryId): Promise<void>
}
```

## 🎯 Use Cases

### User Use Cases

#### RegisterUserUseCase

```typescript
export class RegisterUserUseCase {
  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    // 1. Validate input data
    // 2. Check email uniqueness
    // 3. Create user aggregate
    // 4. Generate verification token
    // 5. Persist to repository
    // 6. Emit UserRegisteredEvent (trigger email)
  }
}
```

#### VerifyEmailUseCase

```typescript
export class VerifyEmailUseCase {
  async execute(input: VerifyEmailInput): Promise<VerifyEmailOutput> {
    // 1. Find user by token
    // 2. Validate token expiration
    // 3. Mark email as verified
    // 4. Invalidate token
    // 5. Emit UserEmailVerifiedEvent
  }
}
```

#### LoginUserUseCase

```typescript
export class LoginUserUseCase {
  async execute(input: LoginUserInput): Promise<LoginUserOutput> {
    // 1. Find user by email
    // 2. Verify email is confirmed
    // 3. Validate password
    // 4. Generate JWT access token (15 min)
    // 5. Generate refresh token (7 days)
    // 6. Return tokens
  }
}
```

### Group Use Cases

#### CreateGroupUseCase

```typescript
export class CreateGroupUseCase {
  async execute(input: CreateGroupInput): Promise<CreateGroupOutput> {
    // 1. Validate input data
    // 2. Check user can join another group (limit 5)
    // 3. Create group aggregate
    // 4. Add creator as ADMIN
    // 5. Generate invite token
    // 6. Persist to repository
    // 7. Emit GroupCreatedEvent
  }
}
```

#### InviteMemberUseCase

```typescript
export class InviteMemberUseCase {
  async execute(input: InviteMemberInput): Promise<InviteMemberOutput> {
    // 1. Load group aggregate
    // 2. Validate user has invite permission
    // 3. Check group member limit (10)
    // 4. Check target user group limit (5)
    // 5. Validate invite token
    // 6. Add member to group
    // 7. Increment token usage
    // 8. Emit MemberAddedEvent
  }
}
```

### Expense Use Cases

#### CreateExpenseUseCase

```typescript
export class CreateExpenseUseCase {
  async execute(input: CreateExpenseInput): Promise<CreateExpenseOutput> {
    // 1. Validate input data
    // 2. Check user has expense creation permission
    // 3. Validate category exists and is active
    // 4. Create expense aggregate
    // 5. If recurrent, validate recurrence pattern
    // 6. Persist to repository
    // 7. Emit ExpenseCreatedEvent
    // 8. If recurrent, schedule generation job
  }
}
```

#### ConfirmPaymentUseCase

```typescript
export class ConfirmPaymentUseCase {
  async execute(input: ConfirmPaymentInput): Promise<ConfirmPaymentOutput> {
    // 1. Load expense aggregate
    // 2. Validate user has payment permission
    // 3. Check expense not already paid
    // 4. Mark as paid with timestamp and user
    // 5. Persist changes
    // 6. Emit ExpensePaidEvent
  }
}
```

#### ListGroupExpensesUseCase

```typescript
export class ListGroupExpensesUseCase {
  async execute(input: ListGroupExpensesInput): Promise<ListGroupExpensesOutput> {
    // 1. Validate user has group access
    // 2. Apply filters (category, date range, paid status)
    // 3. Apply pagination and sorting
    // 4. Return paginated results
  }
}
```

## 🔐 Business Invariants

### System-Wide Invariants

1. **Entity References**: Todas as referências de chave estrangeira devem apontar para entidades existentes e ativas
2. **Soft Deletion**: Entidades com dependências usam soft deletion (is_active ou is_archived flag)
3. **Audit Trail**: Todas as mudanças devem ser rastreáveis com timestamps
4. **Idempotency**: Operações devem ser idempotentes onde possível

### User-Specific Invariants

1. **Email Uniqueness**: Emails devem ser únicos no sistema
2. **Verification Required**: Usuários não verificados não podem acessar funcionalidades principais
3. **Password Security**: Senhas sempre hasheadas, nunca em texto plano
4. **Token Expiration**: Todos os tokens têm tempo de expiração definido

### Group-Specific Invariants

1. **Member Limits**: Usuário máximo 5 grupos, grupo máximo 10 membros
2. **Admin Requirement**: Sempre pelo menos um ADMIN por grupo
3. **Owner Persistence**: Owner não pode sair sem transferir ownership
4. **Permission Hierarchy**: ADMIN > MEMBER > VIEWER

### Expense-Specific Invariants

1. **Amount Positivity**: Valores de despesa devem ser positivos
2. **Payment Immutability**: Despesas pagas não podem ser editadas
3. **Recurrence Consistency**: Despesas filhas mantêm referência ao parent
4. **Category Validation**: Categoria deve existir e estar ativa

## 📈 Performance Considerations

### Aggregate Size Management

- User aggregate é leve e focado em identidade
- Group aggregate inclui apenas membros ativos (Map)
- Expense aggregate não carrega relações completas (apenas IDs)
- Operações de listagem usam queries otimizadas no repositório

### Event Sourcing

- Domain events permitem processamento assíncrono
- Email sending é assíncrono via eventos
- Recurrent expense generation é job agendado
- Event replay para recuperação de sistema

### Caching Strategy

- Categorias são cached (raramente mudam)
- Group members cached por sessão do usuário
- Expense lists com TTL de 5 minutos
- User permissions cached após load

## 🧪 Testing Strategy

### Domain Tests

- **Unit Tests**: Regras de negócio de entidades e value objects
- **Integration Tests**: Implementações de repository e constraints de banco
- **Domain Tests**: Orquestração de use cases e domain services

### Test Data Builders

```typescript
export class UserFakeBuilder {
  static aUser(): UserFakeBuilder
  static theUsers(count: number): UserFakeBuilder[]

  withEmail(email: string): UserFakeBuilder
  withVerifiedEmail(): UserFakeBuilder
  build(): User
}

export class GroupFakeBuilder {
  static aGroup(): GroupFakeBuilder

  withOwner(user: User): GroupFakeBuilder
  withMembers(...users: User[]): GroupFakeBuilder
  build(): Group
}

export class ExpenseFakeBuilder {
  static anExpense(): ExpenseFakeBuilder
  static aRecurrentExpense(): ExpenseFakeBuilder

  withAmount(amount: number): ExpenseFakeBuilder
  withCategory(category: Category): ExpenseFakeBuilder
  paid(): ExpenseFakeBuilder
  build(): Expense
}
```

## 📚 Related Documentation

- [Architecture Overview](./ARCHITECTURE.md)
- [API Documentation](./API.md)
- [Development Setup](./DEVELOPMENT.md)

---

*Baseado nos princípios de Clean Architecture e Domain-Driven Design*
