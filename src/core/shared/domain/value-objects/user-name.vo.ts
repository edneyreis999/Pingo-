import { InvalidArgumentError } from '../errors/invalid-argument.error';
import { ValueObject } from '../value-object';

export class UserName extends ValueObject {
  readonly value: string;

  constructor(name: string) {
    super();
    const normalized = UserName.normalize(name);
    if (normalized.length < 2 || normalized.length > 100) {
      throw new InvalidArgumentError('Invalid name');
    }
    this.value = normalized;
  }

  private static normalize(name: string | null | undefined): string {
    if (!name) {
      return '';
    }
    return name.trim().replace(/\s+/g, ' ');
  }

  toString() {
    return this.value;
  }
}
