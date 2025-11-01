import crypto from 'crypto';
import {
  GenerateTokenOptions,
  GeneratedToken,
  RandomTokenGenerator,
} from '../../application/gateways/token-generator.gateway';

export type RandomTokenGeneratorConfig = {
  defaultSize?: number;
  hashAlgorithm?: 'sha256' | 'sha512';
};

export class CryptoRandomTokenGenerator implements RandomTokenGenerator {
  private readonly defaultSize: number;
  private readonly hashAlgorithm: 'sha256' | 'sha512';

  constructor(config: RandomTokenGeneratorConfig = {}) {
    this.defaultSize = config.defaultSize ?? 48;
    this.hashAlgorithm = config.hashAlgorithm ?? 'sha256';
  }

  async generate(options: GenerateTokenOptions): Promise<GeneratedToken> {
    const size = options.size ?? this.defaultSize;
    const expires_at = new Date(Date.now() + options.expiresInSeconds * 1000);
    const buffer = crypto.randomBytes(size);
    const token = buffer.toString('base64url');
    const token_hash = this.hash(token);

    return {
      token,
      token_hash,
      expires_at,
    };
  }

  hash(token: string): string {
    return crypto.createHash(this.hashAlgorithm).update(token).digest('hex');
  }
}
