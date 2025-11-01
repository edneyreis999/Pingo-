import { InvalidArgumentError } from '../../errors/invalid-argument.error';
import { UserName } from '../user-name.vo';

describe('UserName Value Object', () => {
  it('should normalize whitespace and accept valid names', () => {
    const vo = new UserName('  Maria   das   Dores ');
    expect(vo.value).toBe('Maria das Dores');
  });

  it.each(['', ' ', 'a', 'a'.repeat(101)])(
    'should reject invalid name "%s"',
    (input) => {
      expect(() => new UserName(input)).toThrow(
        new InvalidArgumentError('Invalid name'),
      );
    },
  );
});
