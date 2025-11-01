import { IUseCase } from '../../../../shared/application/use-case.interface';
import { InvalidArgumentError } from '../../../../shared/domain/errors/invalid-argument.error';
import { NotFoundError } from '../../../../shared/domain/errors/not-found.error';
import { DomainEventMediator } from '../../../../shared/domain/events/domain-event-mediator';
import { RandomTokenGenerator } from '../../gateways/token-generator.gateway';
import { IEmailVerificationTokenRepository } from '../../../domain/auth-token.repository';
import { IUserRepository } from '../../../domain/user.repository';
import { User } from '../../../domain/user.aggregate';
import { VerifyEmailInput } from './verify-email.input';
import { VerifyEmailOutput } from './verify-email.output';

export class VerifyEmailUseCase
  implements IUseCase<VerifyEmailInput, VerifyEmailOutput>
{
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly emailVerificationTokenRepository: IEmailVerificationTokenRepository,
    private readonly tokenGenerator: RandomTokenGenerator,
    private readonly domainEventMediator: DomainEventMediator,
  ) {}

  async execute(input: VerifyEmailInput): Promise<VerifyEmailOutput> {
    const cleanedToken = input.token?.trim();
    if (!cleanedToken) {
      throw new InvalidArgumentError('Invalid or expired token');
    }

    const tokenHash = this.tokenGenerator.hash(cleanedToken);
    const token =
      await this.emailVerificationTokenRepository.findByTokenHash(tokenHash);

    if (!token || token.isExpired() || token.isConsumed()) {
      throw new InvalidArgumentError('Invalid or expired token');
    }

    const user = await this.userRepository.findById(token.user_id);
    if (!user) {
      throw new NotFoundError(token.user_id.id, User);
    }

    const verifiedAt = new Date();
    token.markAsConsumed(verifiedAt);
    user.markEmailAsVerified(verifiedAt);

    await this.emailVerificationTokenRepository.update(token);
    await this.userRepository.update(user);

    await this.domainEventMediator.publish(user);
    await this.domainEventMediator.publishIntegrationEvents(user);

    return {
      user: {
        id: user.user_id.id,
        email: user.email.value,
        is_email_verified: user.is_email_verified,
        verified_at: user.email_verified_at!,
      },
    };
  }
}
