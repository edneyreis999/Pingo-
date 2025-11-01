import { IUseCase } from '../../../../shared/application/use-case.interface';
import { DomainEventMediator } from '../../../../shared/domain/events/domain-event-mediator';
import { UserEmail } from '../../../../shared/domain/value-objects/user-email.vo';
import { AuthNotificationGateway } from '../../gateways/auth-notification.gateway';
import { RandomTokenGenerator } from '../../gateways/token-generator.gateway';
import { IPasswordResetTokenRepository } from '../../../domain/auth-token.repository';
import { IUserRepository } from '../../../domain/user.repository';
import { PasswordResetToken } from '../../../domain/password-reset-token.entity';
import { ForgotPasswordInput } from './forgot-password.input';

const DEFAULT_RESET_TOKEN_EXPIRATION = 60 * 60; // 1h

type ForgotPasswordConfig = {
  resetTokenExpiresInSeconds?: number;
};

export class ForgotPasswordUseCase
  implements IUseCase<ForgotPasswordInput, void>
{
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenGenerator: RandomTokenGenerator,
    private readonly passwordResetTokenRepository: IPasswordResetTokenRepository,
    private readonly notificationGateway: AuthNotificationGateway,
    private readonly domainEventMediator: DomainEventMediator,
    private readonly config: ForgotPasswordConfig = {},
  ) {}

  async execute(input: ForgotPasswordInput): Promise<void> {
    const emailVO = new UserEmail(input.email);
    const user = await this.userRepository.findByEmail(emailVO);

    if (!user) {
      return;
    }

    await this.passwordResetTokenRepository.deleteByUserId(user.user_id);

    const generated = await this.tokenGenerator.generate({
      expiresInSeconds:
        this.config.resetTokenExpiresInSeconds ??
        DEFAULT_RESET_TOKEN_EXPIRATION,
    });

    const passwordResetToken = PasswordResetToken.create({
      user_id: user.user_id,
      token_hash: generated.token_hash,
      expires_at: generated.expires_at,
    });

    await this.passwordResetTokenRepository.insert(passwordResetToken);

    user.recordPasswordResetRequest({
      reset_token: generated.token,
      expires_at: generated.expires_at,
      requested_at: new Date(),
    });

    await this.userRepository.update(user);

    await this.notificationGateway.sendPasswordResetEmail({
      userId: user.user_id.id,
      email: user.email.value,
      name: user.name.value,
      resetToken: generated.token,
      expiresAt: generated.expires_at,
    });

    await this.domainEventMediator.publish(user);
    await this.domainEventMediator.publishIntegrationEvents(user);
  }
}
