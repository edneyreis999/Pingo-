import request from 'supertest';
import { startApp } from '../../src/nest-modules/shared-module/testing/helpers';
import { AuthProviderTokens } from '../../src/nest-modules/auth-module/providers/auth.providers';
import {
  RandomTokenGenerator,
  GeneratedToken,
  GenerateTokenOptions,
} from '../../src/core/account/application/gateways/token-generator.gateway';
import crypto from 'crypto';

class FixedTokenGenerator implements RandomTokenGenerator {
  private readonly token = 'test-token';

  async generate(options: GenerateTokenOptions): Promise<GeneratedToken> {
    return {
      token: this.token,
      token_hash: this.hash(this.token),
      expires_at: new Date(Date.now() + options.expiresInSeconds * 1000),
    };
  }

  hash(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

const unwrap = <T = any>(res: request.Response): T =>
  (res.body && res.body.data ? res.body.data : res.body) as T;

describe('AuthController (e2e)', () => {
  const emailSenderMock = {
    send: jest.fn().mockResolvedValue(undefined),
  };

  const app = startApp((builder) =>
    builder
      .overrideProvider(AuthProviderTokens.RANDOM_TOKEN_GENERATOR)
      .useClass(FixedTokenGenerator)
      .overrideProvider(AuthProviderTokens.EMAIL_SENDER)
      .useValue(emailSenderMock),
  );

  beforeAll(() => {
    process.env.RABBITMQ_URI = 'disabled';
    process.env.RABBITMQ_REGISTER_HANDLERS = 'false';
  });

  beforeEach(() => {
    emailSenderMock.send.mockClear();
  });

  it('performs full authentication flow', async () => {
    const server = app.app.getHttpServer();
    const unique = Date.now();
    const email = `auth.e2e+${unique}@example.com`;
    const password = 'Abcdef12';

    const registerRes = await request(server)
      .post('/auth/register')
      .send({ name: 'Maria Example', email, password })
      .expect(201);

    expect(unwrap(registerRes)).toEqual(
      expect.objectContaining({
        user: expect.objectContaining({
          id: expect.any(String),
          name: 'Maria Example',
          email,
          is_email_verified: false,
        }),
        verification_expires_at: expect.any(String),
      }),
    );
    expect(emailSenderMock.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: email }),
    );

    const verifyRes = await request(server)
      .post('/auth/verify-email')
      .send({ token: 'test-token' })
      .expect(201);

    expect(unwrap(verifyRes)).toEqual(
      expect.objectContaining({
        user: expect.objectContaining({
          id: unwrap(registerRes).user.id,
          email,
          is_email_verified: true,
        }),
      }),
    );

    const loginRes = await request(server)
      .post('/auth/login')
      .send({ email, password })
      .expect(201);

    const loginPayload = unwrap(loginRes);
    expect(loginPayload.user).toEqual(
      expect.objectContaining({
        id: unwrap(registerRes).user.id,
        email,
        is_email_verified: true,
      }),
    );
    expect(loginPayload.access_token).toEqual(expect.any(String));
    expect(loginPayload.refresh_token).toEqual(expect.any(String));
    expect(Number(loginPayload.expires_in)).not.toBeNaN();

    const refreshRes = await request(server)
      .post('/auth/refresh')
      .send({ refresh_token: loginPayload.refresh_token })
      .expect(201);

    const refreshPayload = unwrap(refreshRes);
    expect(refreshPayload.access_token).toEqual(expect.any(String));
    expect(refreshPayload.refresh_token).toEqual(expect.any(String));
    expect(Number(refreshPayload.expires_in)).not.toBeNaN();

    await request(server)
      .post('/auth/forgot-password')
      .send({ email })
      .expect(201);

    await request(server)
      .post('/auth/reset-password')
      .send({ token: 'test-token', password: 'NewPass123' })
      .expect(201);

    const loginRes2 = await request(server)
      .post('/auth/login')
      .send({ email, password: 'NewPass123' })
      .expect(201);

    const loginPayload2 = unwrap(loginRes2);

    const profileRes = await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${loginPayload2.access_token}`)
      .expect(200);

    const profilePayload = unwrap(profileRes);
    expect(profilePayload).toEqual(
      expect.objectContaining({
        id: unwrap(registerRes).user.id,
        email,
        is_email_verified: true,
      }),
    );
  });
});
