import { PasswordHasher } from '../../application/gateways/password-hasher.gateway';
import bcrypt from 'bcrypt';

export type BcryptPasswordHasherConfig = {
  cost?: number;
};

export class BcryptPasswordHasher implements PasswordHasher {
  private readonly cost: number;

  constructor(config: BcryptPasswordHasherConfig = {}) {
    this.cost = config.cost ?? 12;
  }

  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  async compare(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }
}
