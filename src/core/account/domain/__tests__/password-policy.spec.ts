import { InvalidArgumentError } from '../../../shared/domain/errors/invalid-argument.error';
import { PasswordPolicy } from '../password-policy';

describe('PasswordPolicy', () => {
  it('should accept strong passwords', () => {
    expect(() => PasswordPolicy.assertValid('Abcdef12')).not.toThrow();
  });

  it.each(['', 'short', 'lowercase', 'UPPERCASE', 'NoNumber', '12345678'])(
    'should reject weak password "%s"',
    (password) => {
      expect(() => PasswordPolicy.assertValid(password)).toThrow(
        InvalidArgumentError,
      );
    },
  );
});
