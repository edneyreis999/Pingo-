import { Entity } from '../../shared/domain/entity';
import { InvalidArgumentError } from '../../shared/domain/errors/invalid-argument.error';
import { ValueObject } from '../../shared/domain/value-object';
import { Uuid } from '../../shared/domain/value-objects/uuid.vo';
import { UserId } from './user.aggregate';

export class EmailVerificationTokenId extends Uuid {}

type EmailVerificationTokenConstructorProps = {
  token_id?: EmailVerificationTokenId;
  user_id: UserId;
  token_hash: string;
  expires_at: Date;
  consumed_at?: Date | null;
  created_at?: Date;
};

type EmailVerificationTokenCreateProps = {
  user_id: UserId;
  token_hash: string;
  expires_at: Date;
  created_at?: Date;
};

export class EmailVerificationToken extends Entity {
  readonly token_id: EmailVerificationTokenId;
  readonly user_id: UserId;
  readonly token_hash: string;
  readonly expires_at: Date;
  private _consumed_at: Date | null;
  readonly created_at: Date;

  private constructor(props: EmailVerificationTokenConstructorProps) {
    super();
    const created_at = props.created_at ?? new Date();
    this.token_id = props.token_id ?? new EmailVerificationTokenId();
    this.user_id = props.user_id;
    this.token_hash = EmailVerificationToken.ensureHash(props.token_hash);
    this.expires_at = props.expires_at;
    this._consumed_at = props.consumed_at ?? null;
    this.created_at = created_at;
  }

  static create(
    props: EmailVerificationTokenCreateProps,
  ): EmailVerificationToken {
    return new EmailVerificationToken(props);
  }

  static restore(props: EmailVerificationTokenConstructorProps) {
    return new EmailVerificationToken(props);
  }

  get consumed_at(): Date | null {
    return this._consumed_at;
  }

  markAsConsumed(consumed_at: Date = new Date()) {
    this._consumed_at = consumed_at;
  }

  isConsumed(): boolean {
    return !!this._consumed_at;
  }

  isExpired(reference: Date = new Date()): boolean {
    return reference >= this.expires_at;
  }

  get entity_id(): ValueObject {
    return this.token_id;
  }

  toJSON() {
    return {
      token_id: this.token_id.id,
      user_id: this.user_id.id,
      token_hash: this.token_hash,
      expires_at: this.expires_at,
      consumed_at: this.consumed_at,
      created_at: this.created_at,
    };
  }

  private static ensureHash(hash: string): string {
    const normalized = (hash ?? '').trim();
    if (!normalized) {
      throw new InvalidArgumentError('Invalid token hash');
    }
    return normalized;
  }
}
