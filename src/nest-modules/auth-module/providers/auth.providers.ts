import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthNotificationGateway } from '../../../core/account/application/gateways/auth-notification.gateway';
import { JwtTokenManager } from '../../../core/account/application/gateways/jwt-token-manager.gateway';
import { PasswordHasher } from '../../../core/account/application/gateways/password-hasher.gateway';
import { RandomTokenGenerator } from '../../../core/account/application/gateways/token-generator.gateway';
import { ForgotPasswordUseCase } from '../../../core/account/application/use-cases/forgot-password/forgot-password.use-case';
import { GetAuthenticatedProfileUseCase } from '../../../core/account/application/use-cases/get-authenticated-profile/get-authenticated-profile.use-case';
import { LoginUserUseCase } from '../../../core/account/application/use-cases/login-user/login-user.use-case';
import { RefreshTokenUseCase } from '../../../core/account/application/use-cases/refresh-token/refresh-token.use-case';
import { RegisterUserUseCase } from '../../../core/account/application/use-cases/register-user/register-user.use-case';
import { ResetPasswordUseCase } from '../../../core/account/application/use-cases/reset-password/reset-password.use-case';
import { VerifyEmailUseCase } from '../../../core/account/application/use-cases/verify-email/verify-email.use-case';
import {
  IEmailVerificationTokenRepository,
  IPasswordResetTokenRepository,
} from '../../../core/account/domain/auth-token.repository';
import { IUserRepository } from '../../../core/account/domain/user.repository';
import { EmailAuthNotificationGateway } from '../../../core/account/infra/notification/email-auth-notification.gateway';
import { BcryptPasswordHasher } from '../../../core/account/infra/services/bcrypt-password-hasher';
import { JwtTokenManagerImpl } from '../../../core/account/infra/services/jwt-token-manager';
import { CryptoRandomTokenGenerator } from '../../../core/account/infra/services/random-token-generator';
import { EmailSender } from '../../../core/shared/application/email/email-sender';
import { DomainEventMediator } from '../../../core/shared/domain/events/domain-event-mediator';
import { ConsoleEmailSender } from '../../../core/shared/infra/email/console-email.sender';
import { NodemailerEmailSender } from '../../../core/shared/infra/email/nodemailer-email.sender';

export const AuthProviderTokens = {
  PASSWORD_HASHER: 'PasswordHasher',
  RANDOM_TOKEN_GENERATOR: 'RandomTokenGenerator',
  EMAIL_SENDER: 'EmailSender',
  AUTH_NOTIFICATION_GATEWAY: 'AuthNotificationGateway',
  JWT_MANAGER: 'JWT_MANAGER',
} as const;

export const AuthProviders: Provider[] = [
  {
    provide: AuthProviderTokens.PASSWORD_HASHER,
    useFactory: (configService: ConfigService) =>
      new BcryptPasswordHasher({
        cost: configService.get<number>('BCRYPT_COST', 12),
      }),
    inject: [ConfigService],
  },
  {
    provide: AuthProviderTokens.RANDOM_TOKEN_GENERATOR,
    useFactory: () => new CryptoRandomTokenGenerator(),
  },
  {
    provide: AuthProviderTokens.EMAIL_SENDER,
    useFactory: (configService: ConfigService) => {
      const consoleSender = new ConsoleEmailSender();
      const enableEmails = Boolean(
        configService.get<boolean>('ENABLE_EMAIL_NOTIFICATIONS', false),
      );

      console.log(`------ habilitado email sender: ${enableEmails}`);

      if (!enableEmails) {
        return consoleSender;
      }

      return new NodemailerEmailSender({
        host: configService.get<string>('EMAIL_HOST')!,
        port: Number(configService.get<number>('EMAIL_PORT') ?? 587),
        secure: configService.get<boolean>('EMAIL_SECURE', false),
        user: configService.get<string>('USER_EMAIL')!,
        password: configService.get<string>('EMAIL_PASSWORD')!,
        defaultFrom: configService.get<string>('USER_EMAIL')!,
        rejectUnauthorized: configService.get<boolean>(
          'EMAIL_REJECT_UNAUTHORIZED',
          true,
        ),
        maxRetries: Number(
          configService.get<number>('EMAIL_RETRY_ATTEMPTS', 2),
        ),
        retryDelayMs: Number(
          configService.get<number>('EMAIL_RETRY_DELAY_MS', 1500),
        ),
        fallbackSender: consoleSender,
      });
    },
    inject: [ConfigService],
  },
  {
    provide: AuthProviderTokens.AUTH_NOTIFICATION_GATEWAY,
    useFactory: (emailSender: EmailSender, configService: ConfigService) =>
      new EmailAuthNotificationGateway(emailSender, {
        frontendBaseUrl: configService.get<string>(
          'FRONTEND_URL',
          'http://localhost:3001',
        ),
        fromName: configService.get<string>('MAIL_FROM_NAME', 'Pingos'),
      }),
    inject: [AuthProviderTokens.EMAIL_SENDER, ConfigService],
  },
  {
    provide: AuthProviderTokens.JWT_MANAGER,
    useFactory: (configService: ConfigService) => {
      // Use JWT_EXPIRES_IN and JWT_REFRESH_EXPIRES_IN from .env (strings like "15m", "7d")
      // The jwt.sign() accepts both numbers (seconds) and strings (timespan)
      const accessExpiresIn = configService.get<string>('JWT_EXPIRES_IN', '15m');
      const refreshExpiresIn = configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');

      return new JwtTokenManagerImpl({
        accessTokenSecret: configService.get<string>('JWT_SECRET')!,
        refreshTokenSecret: configService.get<string>('JWT_REFRESH_SECRET')!,
        // Pass as string or convert to number if needed - jwt library accepts both
        accessTokenExpiresIn: accessExpiresIn as any,
        refreshTokenExpiresIn: refreshExpiresIn as any,
        issuer: configService.get<string>('JWT_ISSUER', 'pingos'),
        audience: configService.get<string>('JWT_AUDIENCE', 'pingos-api'),
      });
    },
    inject: [ConfigService],
  },
  {
    provide: RegisterUserUseCase,
    useFactory: (
      userRepository: IUserRepository,
      passwordHasher: PasswordHasher,
      tokenGenerator: RandomTokenGenerator,
      emailVerificationTokenRepository: IEmailVerificationTokenRepository,
      notificationGateway: AuthNotificationGateway,
      domainEventMediator: DomainEventMediator,
      configService: ConfigService,
    ) =>
      new RegisterUserUseCase(
        userRepository,
        passwordHasher,
        tokenGenerator,
        emailVerificationTokenRepository,
        notificationGateway,
        domainEventMediator,
        {
          verificationTokenExpiresInSeconds: configService.get<number>(
            'AUTH_VERIFICATION_TOKEN_EXPIRES_IN',
            24 * 60 * 60,
          ),
        },
      ),
    inject: [
      'UserRepository',
      AuthProviderTokens.PASSWORD_HASHER,
      AuthProviderTokens.RANDOM_TOKEN_GENERATOR,
      'EmailVerificationTokenRepository',
      AuthProviderTokens.AUTH_NOTIFICATION_GATEWAY,
      DomainEventMediator,
      ConfigService,
    ],
  },
  {
    provide: VerifyEmailUseCase,
    useFactory: (
      userRepository: IUserRepository,
      emailVerificationTokenRepository: IEmailVerificationTokenRepository,
      tokenGenerator: RandomTokenGenerator,
      domainEventMediator: DomainEventMediator,
    ) =>
      new VerifyEmailUseCase(
        userRepository,
        emailVerificationTokenRepository,
        tokenGenerator,
        domainEventMediator,
      ),
    inject: [
      'UserRepository',
      'EmailVerificationTokenRepository',
      AuthProviderTokens.RANDOM_TOKEN_GENERATOR,
      DomainEventMediator,
    ],
  },
  {
    provide: LoginUserUseCase,
    useFactory: (
      userRepository: IUserRepository,
      passwordHasher: PasswordHasher,
      jwtManager: JwtTokenManager,
      domainEventMediator: DomainEventMediator,
    ) =>
      new LoginUserUseCase(
        userRepository,
        passwordHasher,
        jwtManager,
        domainEventMediator,
      ),
    inject: [
      'UserRepository',
      AuthProviderTokens.PASSWORD_HASHER,
      AuthProviderTokens.JWT_MANAGER,
      DomainEventMediator,
    ],
  },
  {
    provide: RefreshTokenUseCase,
    useFactory: (
      userRepository: IUserRepository,
      jwtManager: JwtTokenManager,
      domainEventMediator: DomainEventMediator,
    ) =>
      new RefreshTokenUseCase(userRepository, jwtManager, domainEventMediator),
    inject: [
      'UserRepository',
      AuthProviderTokens.JWT_MANAGER,
      DomainEventMediator,
    ],
  },
  {
    provide: ForgotPasswordUseCase,
    useFactory: (
      userRepository: IUserRepository,
      tokenGenerator: RandomTokenGenerator,
      passwordResetTokenRepository: IPasswordResetTokenRepository,
      notificationGateway: AuthNotificationGateway,
      domainEventMediator: DomainEventMediator,
      configService: ConfigService,
    ) =>
      new ForgotPasswordUseCase(
        userRepository,
        tokenGenerator,
        passwordResetTokenRepository,
        notificationGateway,
        domainEventMediator,
        {
          resetTokenExpiresInSeconds: configService.get<number>(
            'AUTH_RESET_TOKEN_EXPIRES_IN',
            60 * 60,
          ),
        },
      ),
    inject: [
      'UserRepository',
      AuthProviderTokens.RANDOM_TOKEN_GENERATOR,
      'PasswordResetTokenRepository',
      AuthProviderTokens.AUTH_NOTIFICATION_GATEWAY,
      DomainEventMediator,
      ConfigService,
    ],
  },
  {
    provide: ResetPasswordUseCase,
    useFactory: (
      userRepository: IUserRepository,
      passwordResetTokenRepository: IPasswordResetTokenRepository,
      passwordHasher: PasswordHasher,
      tokenGenerator: RandomTokenGenerator,
      domainEventMediator: DomainEventMediator,
    ) =>
      new ResetPasswordUseCase(
        userRepository,
        passwordResetTokenRepository,
        passwordHasher,
        tokenGenerator,
        domainEventMediator,
      ),
    inject: [
      'UserRepository',
      'PasswordResetTokenRepository',
      AuthProviderTokens.PASSWORD_HASHER,
      AuthProviderTokens.RANDOM_TOKEN_GENERATOR,
      DomainEventMediator,
    ],
  },
  {
    provide: GetAuthenticatedProfileUseCase,
    useFactory: (userRepository: IUserRepository) =>
      new GetAuthenticatedProfileUseCase(userRepository),
    inject: ['UserRepository'],
  },
];
