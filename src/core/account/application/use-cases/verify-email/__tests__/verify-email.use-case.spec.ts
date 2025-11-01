import { VerifyEmailUseCase } from '../verify-email.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { IEmailVerificationTokenRepository } from '../../../../domain/auth-token.repository';
import { RandomTokenGenerator } from '../../../gateways/token-generator.gateway';
import { DomainEventMediator } from '../../../../../shared/domain/events/domain-event-mediator';
import { EmailVerificationToken } from '../../../../domain/email-verification-token.entity';
import { User } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { InvalidArgumentError } from '../../../../../shared/domain/errors/invalid-argument.error';

describe('VerifyEmailUseCase', () => {
  const makeUser = () =>
    User.register({
      name: new UserName('Verify User'),
      email: new UserEmail('verify@example.com'),
      password: new HashedPassword(
        '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6',
      ),
    });

  const setup = (token?: EmailVerificationToken, user?: User) => {
    const userRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    const emailVerificationTokenRepository = {
      findByTokenHash: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<IEmailVerificationTokenRepository>;

    const tokenGenerator = {
      hash: jest.fn((value: string) => value),
    } as unknown as jest.Mocked<RandomTokenGenerator>;

    const domainEventMediator = {
      publish: jest.fn(),
      publishIntegrationEvents: jest.fn(),
    } as unknown as jest.Mocked<DomainEventMediator>;

    if (token) {
      emailVerificationTokenRepository.findByTokenHash.mockResolvedValue(token);
    }

    if (user) {
      userRepository.findById.mockResolvedValue(user);
    }

    const useCase = new VerifyEmailUseCase(
      userRepository,
      emailVerificationTokenRepository,
      tokenGenerator,
      domainEventMediator,
    );

    return {
      useCase,
      userRepository,
      emailVerificationTokenRepository,
      tokenGenerator,
      domainEventMediator,
    };
  };

  it('should verify email and mark token as consumed', async () => {
    const user = makeUser();
    const token = EmailVerificationToken.create({
      user_id: user.user_id,
      token_hash: 'token-hash',
      expires_at: new Date(Date.now() + 60 * 60 * 1000),
    });

    const {
      useCase,
      userRepository,
      emailVerificationTokenRepository,
      domainEventMediator,
    } = setup(token, user);

    const output = await useCase.execute({ token: 'token-hash' });

    expect(
      emailVerificationTokenRepository.findByTokenHash,
    ).toHaveBeenCalledWith('token-hash');
    expect(emailVerificationTokenRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({ token_id: token.token_id }),
    );
    expect(userRepository.update).toHaveBeenCalledWith(user);
    expect(domainEventMediator.publish).toHaveBeenCalledTimes(1);
    expect(output.user.is_email_verified).toBe(true);
  });

  it('should throw when token is invalid', async () => {
    const { useCase } = setup();

    await expect(useCase.execute({ token: 'invalid' })).rejects.toBeInstanceOf(
      InvalidArgumentError,
    );
  });
});
