import { AggregateRoot } from '../../shared/domain/aggregate-root';
import { IDomainEvent } from '../../shared/domain/events/domain-event.interface';
import { InvalidArgumentError } from '../../shared/domain/errors/invalid-argument.error';
import { ValueObject } from '../../shared/domain/value-object';
import { Uuid } from '../../shared/domain/value-objects/uuid.vo';
import { HashedPassword } from '../../shared/domain/value-objects/hashed-password.vo';
import { UserEmail } from '../../shared/domain/value-objects/user-email.vo';
import { UserName } from '../../shared/domain/value-objects/user-name.vo';

export class UserId extends Uuid {}

export type UserConstructorProps = {
  user_id?: UserId;
  name: UserName;
  email: UserEmail;
  password: HashedPassword;
  is_email_verified?: boolean;
  email_verified_at?: Date | null;
  is_active?: boolean;
  created_at?: Date;
  updated_at?: Date;
  last_login_at?: Date | null;
};

export type RegisterUserProps = {
  name: UserName;
  email: UserEmail;
  password: HashedPassword;
  now?: Date;
};

export type PasswordResetRequestProps = {
  reset_token: string;
  expires_at: Date;
  requested_at?: Date;
};

export class User extends AggregateRoot {
  readonly user_id: UserId;
  private _name: UserName;
  private _email: UserEmail;
  private _password: HashedPassword;
  private _is_email_verified: boolean;
  private _email_verified_at: Date | null;
  private _is_active: boolean;
  private _created_at: Date;
  private _updated_at: Date;
  private _last_login_at: Date | null;

  constructor(props: UserConstructorProps) {
    super();
    const createdAt = props.created_at ?? new Date();
    this.user_id = props.user_id ?? new UserId();
    this._name = props.name;
    this._email = props.email;
    this._password = props.password;
    this._is_email_verified = props.is_email_verified ?? false;
    this._email_verified_at = props.email_verified_at ?? null;
    this._is_active = props.is_active ?? true;
    this._created_at = createdAt;
    this._updated_at = props.updated_at ?? createdAt;
    this._last_login_at = props.last_login_at ?? null;
  }

  static register(props: RegisterUserProps): User {
    const now = props.now ?? new Date();
    const user = new User({
      name: props.name,
      email: props.email,
      password: props.password,
      created_at: now,
      updated_at: now,
    });
    user.applyEvent(
      new UserRegisteredEvent({
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        registered_at: now,
      }),
    );
    return user;
  }

  static restore(props: UserConstructorProps): User {
    return new User(props);
  }

  get entity_id(): ValueObject {
    return this.user_id;
  }

  get name(): UserName {
    return this._name;
  }

  get email(): UserEmail {
    return this._email;
  }

  get password(): HashedPassword {
    return this._password;
  }

  get is_email_verified(): boolean {
    return this._is_email_verified;
  }

  get email_verified_at(): Date | null {
    return this._email_verified_at;
  }

  get is_active(): boolean {
    return this._is_active;
  }

  get created_at(): Date {
    return this._created_at;
  }

  get updated_at(): Date {
    return this._updated_at;
  }

  get last_login_at(): Date | null {
    return this._last_login_at;
  }

  rename(name: UserName) {
    this._name = name;
    this.touch();
  }

  changePassword(password: HashedPassword) {
    this._password = password;
    this.touch();
  }

  deactivate() {
    this._is_active = false;
    this.touch();
  }

  activate() {
    this._is_active = true;
    this.touch();
  }

  markEmailAsVerified(verified_at: Date = new Date()) {
    if (this._is_email_verified) {
      return;
    }

    this._is_email_verified = true;
    this._email_verified_at = verified_at;
    this._updated_at = verified_at;
    this.applyEvent(
      new UserEmailVerifiedEvent({
        user_id: this.user_id,
        email: this.email,
        verified_at,
      }),
    );
  }

  markLoggedIn(logged_in_at: Date = new Date()) {
    this._last_login_at = logged_in_at;
    this._updated_at = logged_in_at;
    this.applyEvent(
      new UserLoggedInEvent({
        user_id: this.user_id,
        email: this.email,
        logged_in_at,
      }),
    );
  }

  recordPasswordResetRequest(props: PasswordResetRequestProps) {
    const requested_at = props.requested_at ?? new Date();
    const token = props.reset_token?.trim();
    if (!token) {
      throw new InvalidArgumentError('Invalid reset token');
    }
    this._updated_at = requested_at;
    this.applyEvent(
      new UserPasswordResetRequestedEvent({
        user_id: this.user_id,
        email: this.email,
        reset_token: token,
        requested_at,
        expires_at: props.expires_at,
      }),
    );
  }

  private touch() {
    this._updated_at = new Date();
  }

  toJSON() {
    return {
      user_id: this.user_id.id,
      name: this.name.value,
      email: this.email.value,
      is_email_verified: this.is_email_verified,
      email_verified_at: this.email_verified_at,
      is_active: this.is_active,
      created_at: this.created_at,
      updated_at: this.updated_at,
      last_login_at: this.last_login_at,
    };
  }
}

type BaseUserEventProps = {
  user_id: UserId;
  email: UserEmail;
};

export class UserRegisteredEvent implements IDomainEvent {
  readonly aggregate_id: UserId;
  readonly occurred_on: Date;
  readonly event_version: number;
  readonly name: UserName;
  readonly email: UserEmail;
  readonly registered_at: Date;

  constructor(
    props: BaseUserEventProps & { name: UserName; registered_at: Date },
  ) {
    this.aggregate_id = props.user_id;
    this.name = props.name;
    this.email = props.email;
    this.registered_at = props.registered_at;
    this.occurred_on = new Date();
    this.event_version = 1;
  }
}

export class UserEmailVerifiedEvent implements IDomainEvent {
  readonly aggregate_id: UserId;
  readonly occurred_on: Date;
  readonly event_version: number;
  readonly email: UserEmail;
  readonly verified_at: Date;

  constructor(
    props: BaseUserEventProps & {
      verified_at: Date;
    },
  ) {
    this.aggregate_id = props.user_id;
    this.email = props.email;
    this.verified_at = props.verified_at;
    this.occurred_on = new Date();
    this.event_version = 1;
  }
}

export class UserLoggedInEvent implements IDomainEvent {
  readonly aggregate_id: UserId;
  readonly occurred_on: Date;
  readonly event_version: number;
  readonly email: UserEmail;
  readonly logged_in_at: Date;

  constructor(
    props: BaseUserEventProps & {
      logged_in_at: Date;
    },
  ) {
    this.aggregate_id = props.user_id;
    this.email = props.email;
    this.logged_in_at = props.logged_in_at;
    this.occurred_on = new Date();
    this.event_version = 1;
  }
}

export class UserPasswordResetRequestedEvent implements IDomainEvent {
  readonly aggregate_id: UserId;
  readonly occurred_on: Date;
  readonly event_version: number;
  readonly email: UserEmail;
  readonly reset_token: string;
  readonly requested_at: Date;
  readonly expires_at: Date;

  constructor(
    props: BaseUserEventProps & {
      reset_token: string;
      requested_at: Date;
      expires_at: Date;
    },
  ) {
    this.aggregate_id = props.user_id;
    this.email = props.email;
    this.reset_token = props.reset_token;
    this.requested_at = props.requested_at;
    this.expires_at = props.expires_at;
    this.occurred_on = new Date();
    this.event_version = 1;
  }
}
