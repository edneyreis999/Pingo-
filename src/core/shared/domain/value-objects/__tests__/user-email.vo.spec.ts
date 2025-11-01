import { InvalidArgumentError } from '../../errors/invalid-argument.error';
import { UserEmail } from '../user-email.vo';

describe('UserEmail Value Object', () => {
  it('should normalize and accept valid email addresses', () => {
    const vo = new UserEmail('  John.Doe+test@Example.com ');
    expect(vo.value).toBe('john.doe+test@example.com');
  });

  it.each([
    '',
    '   ',
    'invalid',
    'missing-at.example.com',
    'missing-domain@',
    'user@localhost',
  ])('should reject invalid email "%s"', (input) => {
    expect(() => new UserEmail(input)).toThrow(
      new InvalidArgumentError('Invalid email'),
    );
  });
});
