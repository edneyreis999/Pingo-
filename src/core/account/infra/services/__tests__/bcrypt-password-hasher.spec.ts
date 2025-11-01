import bcrypt from 'bcrypt';
import { BcryptPasswordHasher } from '../bcrypt-password-hasher';

describe('BcryptPasswordHasher', () => {
  it('should hash and compare passwords using configured cost', async () => {
    const hasher = new BcryptPasswordHasher({ cost: 10 });
    const spy = jest.spyOn(bcrypt, 'hash');

    const hash = await hasher.hash('secret');

    expect(hash).toMatch(/\$2[aby]\$/);
    expect(spy).toHaveBeenCalledWith('secret', 10);

    await expect(hasher.compare('secret', hash)).resolves.toBe(true);
    await expect(hasher.compare('wrong', hash)).resolves.toBe(false);
  });
});
