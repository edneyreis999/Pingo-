import { IUseCase } from '../../../../shared/application/use-case.interface';
import { InvalidArgumentError } from '../../../../shared/domain/errors/invalid-argument.error';
import { NotFoundError } from '../../../../shared/domain/errors/not-found.error';
import { DomainEventMediator } from '../../../../shared/domain/events/domain-event-mediator';
import { HashedPassword } from '../../../../shared/domain/value-objects/hashed-password.vo';
import { PasswordHasher } from '../../gateways/password-hasher.gateway';
import { RandomTokenGenerator } from '../../gateways/token-generator.gateway';
import { IPasswordResetTokenRepository } from '../../../domain/auth-token.repository';
import { PasswordPolicy } from '../../../domain/password-policy';
import { IUserRepository } from '../../../domain/user.repository';
import { User } from '../../../domain/user.aggregate';
import { ResetPasswordInput } from './reset-password.input';

export class ResetPasswordUseCase
  implements IUseCase<ResetPasswordInput, void>
{
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordResetTokenRepository: IPasswordResetTokenRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenGenerator: RandomTokenGenerator,
    private readonly domainEventMediator: DomainEventMediator,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    PasswordPolicy.assertValid(input.password);

    const tokenHash = this.tokenGenerator.hash(input.token.trim());
    const token =
      await this.passwordResetTokenRepository.findActiveByTokenHash(tokenHash);

    if (!token) {
      throw new InvalidArgumentError('Invalid or expired token');
    }

    const user = await this.userRepository.findById(token.user_id);
    if (!user) {
      throw new NotFoundError(token.user_id.id, User);
    }

    const hashedPassword = await this.passwordHasher.hash(input.password);

    user.changePassword(new HashedPassword(hashedPassword));
    token.markAsConsumed(new Date());

    await this.userRepository.update(user);
    await this.passwordResetTokenRepository.update(token);

    await this.domainEventMediator.publish(user);
    await this.domainEventMediator.publishIntegrationEvents(user);
  }
}
