import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthProviders } from './providers/auth.providers';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: (configService: ConfigService) => {
        return {
          secret: configService.get<string>('JWT_SECRET'),
          signOptions: {
            expiresIn: configService.get<number>('JWT_ACCESS_EXPIRES_IN', 900),
            algorithm: 'HS256',
            issuer: configService.get<string>('JWT_ISSUER', 'pingos'),
            audience: configService.get<string>('JWT_AUDIENCE', 'pingos-api'),
          },
        };
      },
      inject: [ConfigService],
      global: true,
    }),
  ],
  controllers: [AuthController],
  providers: [AuthGuard, ...AuthProviders],
  exports: [JwtModule, AuthGuard, ...AuthProviders],
})
export class AuthModule {}
