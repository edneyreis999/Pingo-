import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Test } from 'supertest';

//@ts-expect-error - this is a hack to extend the Test class
Test.prototype.authenticate = function (
  app: INestApplication,
  forceAdmin = true,
) {
  const jwtService = app.get(JwtService);
  const configService = app.get(ConfigService);

  const payload = forceAdmin
    ? {
        realm_access: {
          roles: ['admin-catalog'],
        },
      }
    : {};

  const token = jwtService.sign(payload, {
    issuer: configService.get<string>('JWT_ISSUER', 'pingos'),
    audience: configService.get<string>('JWT_AUDIENCE', 'pingos-api'),
  });

  return this.set('Authorization', `Bearer ${token}`);
};
