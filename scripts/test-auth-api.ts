process.env.NODE_ENV = 'test';
process.env.DB_VENDOR = 'sqlite';
process.env.DB_HOST = ':memory:';
process.env.DB_LOGGING = 'false';
process.env.DB_AUTO_LOAD_MODELS = 'true';
process.env.GOOGLE_CLOUD_CREDENTIALS = '{}';
process.env.GOOGLE_CLOUD_STORAGE_BUCKET_NAME = 'dummy-bucket';
process.env.RABBITMQ_URI = 'disabled';
process.env.RABBITMQ_REGISTER_HANDLERS = 'false';
process.env.JWT_PUBLIC_KEY = 'stub';
process.env.JWT_PRIVATE_KEY = 'stub';
process.env.JWT_SECRET = 'secret-key';
process.env.JWT_REFRESH_SECRET = 'refresh-secret';
process.env.JWT_ACCESS_EXPIRES_IN = '900';
process.env.JWT_REFRESH_EXPIRES_IN = '604800';
process.env.JWT_ISSUER = 'pingos';
process.env.JWT_AUDIENCE = 'pingos-api';
process.env.FRONTEND_URL = 'http://localhost:3001';

import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { applyGlobalConfig } from '../src/nest-modules/global-config';
import { RandomTokenGenerator, GeneratedToken, GenerateTokenOptions } from '../src/core/account/application/gateways/token-generator.gateway';
import crypto from 'crypto';
import { AuthProviderTokens } from '../src/nest-modules/auth-module/providers/auth.providers';

class FixedTokenGenerator implements RandomTokenGenerator {
  private readonly fixedToken = 'test-token';

  async generate(options: GenerateTokenOptions): Promise<GeneratedToken> {
    const expires_at = new Date(Date.now() + options.expiresInSeconds * 1000);
    return {
      token: this.fixedToken,
      token_hash: this.hash(this.fixedToken),
      expires_at,
    };
  }

  hash(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(AuthProviderTokens.RANDOM_TOKEN_GENERATOR)
    .useClass(FixedTokenGenerator)
    .compile();

  const app: INestApplication = moduleRef.createNestApplication();
  applyGlobalConfig(app);
  await app.init();

  const server = app.getHttpServer();
  const email = `maria.example+${Date.now()}@example.com`;
  const password = 'Abcdef12';

  // Register
  const registerRes = await request(server)
    .post('/auth/register')
    .send({ name: 'Maria Example', email, password })
    .expect(201);
  console.log('REGISTER RESPONSE', registerRes.body);

  // Verify email using fixed token
  const verifyRes = await request(server)
    .post('/auth/verify-email')
    .send({ token: 'test-token' })
    .expect(200);
  console.log('VERIFY RESPONSE', verifyRes.body);

  // Login
  const loginRes = await request(server)
    .post('/auth/login')
    .send({ email, password })
    .expect(200);
  console.log('LOGIN RESPONSE', loginRes.body);

  const accessToken = loginRes.body.access_token;
  const refreshToken = loginRes.body.refresh_token;

  // Refresh
  const refreshRes = await request(server)
    .post('/auth/refresh')
    .send({ refresh_token: refreshToken })
    .expect(200);
  console.log('REFRESH RESPONSE', refreshRes.body);

  // Forgot password
  const forgotRes = await request(server)
    .post('/auth/forgot-password')
    .send({ email })
    .expect(200);
  console.log('FORGOT RESPONSE', forgotRes.body);

  // Reset password using fixed token
  const resetRes = await request(server)
    .post('/auth/reset-password')
    .send({ token: 'test-token', password: 'NewPass123' })
    .expect(200);
  console.log('RESET RESPONSE', resetRes.body);

  // Login with new password
  const loginRes2 = await request(server)
    .post('/auth/login')
    .send({ email, password: 'NewPass123' })
    .expect(200);
  console.log('LOGIN (NEW PASSWORD) RESPONSE', loginRes2.body);

  const accessTokenFinal = loginRes2.body.access_token;

  // Profile
  const profileRes = await request(server)
    .get('/auth/me')
    .set('Authorization', `Bearer ${accessTokenFinal}`)
    .expect(200);
  console.log('PROFILE RESPONSE', profileRes.body);

  await app.close();
})();
