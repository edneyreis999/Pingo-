import jwt from 'jsonwebtoken';
import { JwtTokenManagerImpl } from '../jwt-token-manager';

describe('JwtTokenManagerImpl', () => {
  const config = {
    accessTokenSecret: 'access-secret',
    refreshTokenSecret: 'refresh-secret',
    accessTokenExpiresIn: 60,
    refreshTokenExpiresIn: 120,
    issuer: 'pingos',
    audience: 'pingos-api',
  } as const;

  const payload = {
    sub: 'user-id',
    email: 'user@example.com',
    name: 'User Example',
    is_email_verified: true,
  };

  it('should sign and verify access tokens', async () => {
    const manager = new JwtTokenManagerImpl(config);
    const signed = await manager.signAccessToken({ payload });

    expect(signed.token).toBeDefined();
    expect(signed.expires_in).toBe(config.accessTokenExpiresIn);

    const decoded = await manager.verifyAccessToken(signed.token);
    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.email).toBe(payload.email);
  });

  it('should sign and verify refresh tokens', async () => {
    const manager = new JwtTokenManagerImpl(config);
    const signed = await manager.signRefreshToken({
      payload,
    });

    const decoded = await manager.verifyRefreshToken(signed.token);
    expect(decoded.sub).toBe(payload.sub);
    expect(signed.expires_in).toBe(config.refreshTokenExpiresIn);
  });

  it('should throw on invalid tokens', async () => {
    const manager = new JwtTokenManagerImpl(config);

    const otherToken = jwt.sign(payload, 'different-secret');

    await expect(manager.verifyAccessToken(otherToken)).rejects.toThrow();
  });
});
