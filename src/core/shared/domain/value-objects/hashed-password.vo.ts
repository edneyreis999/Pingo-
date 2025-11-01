import { InvalidArgumentError } from '../errors/invalid-argument.error';
import { ValueObject } from '../value-object';

const BCRYPT_REGEX = /^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$/;

export class HashedPassword extends ValueObject {
  readonly value: string;

  constructor(hash: string) {
    super();
    const normalized = (hash ?? '').trim();
    if (!normalized || !BCRYPT_REGEX.test(normalized)) {
      throw new InvalidArgumentError('Invalid hashed password');
    }
    this.value = normalized;
  }

  toString() {
    return this.value;
  }
}
