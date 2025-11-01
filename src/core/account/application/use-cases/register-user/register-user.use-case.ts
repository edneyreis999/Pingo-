import { IUseCase } from '../../../../shared/application/use-case.interface';
import { ConflictError } from '../../../../shared/domain/errors/conflict.error';
import { DomainEventMediator } from '../../../../shared/domain/events/domain-event-mediator';
import { HashedPassword } from '../../../../shared/domain/value-objects/hashed-password.vo';
import { UserEmail } from '../../../../shared/domain/value-objects/user-email.vo';
import { UserName } from '../../../../shared/domain/value-objects/user-name.vo';
import { AuthNotificationGateway } from '../../gateways/auth-notification.gateway';
import { PasswordHasher } from '../../gateways/password-hasher.gateway';
import { RandomTokenGenerator } from '../../gateways/token-generator.gateway';
import { PasswordPolicy } from '../../../domain/password-policy';
import { EmailVerificationToken } from '../../../domain/email-verification-token.entity';
import { IUserRepository } from '../../../domain/user.repository';
import { User } from '../../../domain/user.aggregate';
import { IEmailVerificationTokenRepository } from '../../../domain/auth-token.repository';
import { RegisterUserInput } from './register-user.input';
import { RegisterUserOutput } from './register-user.output';

type RegisterUserConfig = {
  verificationTokenExpiresInSeconds?: number;
};

const DEFAULT_VERIFICATION_TOKEN_EXPIRATION = 60 * 60 * 24; // 24h

export class RegisterUserUseCase
  implements IUseCase<RegisterUserInput, RegisterUserOutput>
{
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenGenerator: RandomTokenGenerator,
    private readonly emailVerificationTokenRepository: IEmailVerificationTokenRepository,
    private readonly notificationGateway: AuthNotificationGateway,
    private readonly domainEventMediator: DomainEventMediator,
    private readonly config: RegisterUserConfig = {},
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    PasswordPolicy.assertValid(input.password);

    const emailVO = new UserEmail(input.email);
    const existingUser = await this.userRepository.findByEmail(emailVO);
    if (existingUser) {
      throw new ConflictError('Email already in use');
    }

    const hashedPassword = await this.passwordHasher.hash(input.password);

    const user = User.register({
      name: new UserName(input.name),
      email: emailVO,
      password: new HashedPassword(hashedPassword),
    });

    await this.userRepository.insert(user);

    await this.emailVerificationTokenRepository.deleteByUserId(user.user_id);

    const verificationToken = await this.tokenGenerator.generate({
      expiresInSeconds:
        this.config.verificationTokenExpiresInSeconds ??
        DEFAULT_VERIFICATION_TOKEN_EXPIRATION,
    });

    const emailVerificationToken = EmailVerificationToken.create({
      user_id: user.user_id,
      token_hash: verificationToken.token_hash,
      expires_at: verificationToken.expires_at,
    });

    await this.emailVerificationTokenRepository.insert(emailVerificationToken);

    await this.notificationGateway.sendVerificationEmail({
      userId: user.user_id.id,
      email: user.email.value,
      name: user.name.value,
      verificationToken: verificationToken.token,
      expiresAt: verificationToken.expires_at,
    });

    await this.domainEventMediator.publish(user);
    await this.domainEventMediator.publishIntegrationEvents(user);

    return {
      user: {
        id: user.user_id.id,
        name: user.name.value,
        email: user.email.value,
        is_email_verified: user.is_email_verified,
      },
      verification_token_expires_at: verificationToken.expires_at,
    };
  }
}
