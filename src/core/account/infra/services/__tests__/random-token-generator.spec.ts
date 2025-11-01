import crypto from 'crypto';
import { CryptoRandomTokenGenerator } from '../random-token-generator';

describe('CryptoRandomTokenGenerator', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should generate random tokens with hash and expiration', async () => {
    const generator = new CryptoRandomTokenGenerator({ defaultSize: 32 });
    jest
      .spyOn(crypto, 'randomBytes')
      .mockReturnValueOnce(Buffer.from('a'.repeat(32)));

    const expiresInSeconds = 60;
    const before = Date.now();
    const result = await generator.generate({
      expiresInSeconds,
    });
    const after = Date.now();

    expect(result.token).toBeDefined();
    expect(result.token_hash).toHaveLength(64);
    expect(result.expires_at.getTime()).toBeGreaterThanOrEqual(
      before + expiresInSeconds * 1000 - 1,
    );
    expect(result.expires_at.getTime()).toBeLessThanOrEqual(
      after + expiresInSeconds * 1000 + 10,
    );
  });

  it('should allow custom size and hashing algorithm', async () => {
    const generator = new CryptoRandomTokenGenerator({
      defaultSize: 16,
      hashAlgorithm: 'sha512',
    });

    const result = await generator.generate({
      expiresInSeconds: 30,
      size: 8,
    });

    expect(result.token_hash).toHaveLength(128);
    expect(generator.hash('custom-token')).toHaveLength(128);
  });
});
