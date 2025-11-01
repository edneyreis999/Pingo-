import { InvalidArgumentError } from '../../shared/domain/errors/invalid-argument.error';

export class PasswordPolicy {
  static assertValid(password: string) {
    if (!password || password.length < 8) {
      throw new InvalidArgumentError(
        'Password must be at least 8 characters long',
      );
    }

    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);

    if (!hasUppercase || !hasLowercase || !hasNumber) {
      throw new InvalidArgumentError(
        'Password must contain uppercase, lowercase letters and numbers',
      );
    }
  }
}
