import { InvalidArgumentError } from '../../errors/invalid-argument.error';
import { HashedPassword } from '../hashed-password.vo';

describe('HashedPassword Value Object', () => {
  it('should accept valid bcrypt hashes', () => {
    const hash = '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';
    const vo = new HashedPassword(hash);
    expect(vo.value).toBe(hash);
  });

  it.each([
    '',
    'short',
    'plaintext',
    '$2b$0$invalidcost................................................................',
    '$2x$12$invalidsaltinvalidsaltinvalidsaltinvalidsaltinvalidsalti',
  ])('should reject invalid hash "%s"', (input) => {
    expect(() => new HashedPassword(input)).toThrow(
      new InvalidArgumentError('Invalid hashed password'),
    );
  });
});
