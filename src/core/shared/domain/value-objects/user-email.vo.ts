import { InvalidArgumentError } from '../errors/invalid-argument.error';
import { ValueObject } from '../value-object';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class UserEmail extends ValueObject {
  readonly value: string;

  constructor(email: string) {
    super();
    const normalized = (email ?? '').trim().toLowerCase();
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      throw new InvalidArgumentError('Invalid email');
    }
    this.value = normalized;
  }

  toString() {
    return this.value;
  }
}
