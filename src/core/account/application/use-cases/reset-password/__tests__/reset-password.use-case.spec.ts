import { ResetPasswordUseCase } from '../reset-password.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { IPasswordResetTokenRepository } from '../../../../domain/auth-token.repository';
import { PasswordHasher } from '../../../gateways/password-hasher.gateway';
import { RandomTokenGenerator } from '../../../gateways/token-generator.gateway';
import { DomainEventMediator } from '../../../../../shared/domain/events/domain-event-mediator';
import { PasswordResetToken } from '../../../../domain/password-reset-token.entity';
import { User } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { InvalidArgumentError } from '../../../../../shared/domain/errors/invalid-argument.error';

const HASHED_PASSWORD =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

const createUser = () =>
  User.register({
    name: new UserName('Reset User'),
    email: new UserEmail('reset@example.com'),
    password: new HashedPassword(HASHED_PASSWORD),
  });

describe('ResetPasswordUseCase', () => {
  const setup = (token?: PasswordResetToken, user?: User) => {
    const userRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    const passwordResetTokenRepository = {
      findActiveByTokenHash: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<IPasswordResetTokenRepository>;

    const passwordHasher = {
      hash: jest.fn(),
    } as unknown as jest.Mocked<PasswordHasher>;

    const tokenGenerator = {
      hash: jest.fn((value: string) => value),
    } as unknown as jest.Mocked<RandomTokenGenerator>;

    const domainEventMediator = {
      publish: jest.fn(),
      publishIntegrationEvents: jest.fn(),
    } as unknown as jest.Mocked<DomainEventMediator>;

    if (token) {
      passwordResetTokenRepository.findActiveByTokenHash.mockResolvedValue(
        token,
      );
    }

    if (user) {
      userRepository.findById.mockResolvedValue(user);
    }

    const useCase = new ResetPasswordUseCase(
      userRepository,
      passwordResetTokenRepository,
      passwordHasher,
      tokenGenerator,
      domainEventMediator,
    );

    return {
      useCase,
      userRepository,
      passwordResetTokenRepository,
      passwordHasher,
      domainEventMediator,
    };
  };

  it('should reset password when token is valid', async () => {
    const user = createUser();
    const token = PasswordResetToken.create({
      user_id: user.user_id,
      token_hash: 'token-hash',
      expires_at: new Date(Date.now() + 60 * 60 * 1000),
    });

    const {
      useCase,
      userRepository,
      passwordResetTokenRepository,
      passwordHasher,
      domainEventMediator,
    } = setup(token, user);

    passwordHasher.hash.mockResolvedValue(
      '$2b$12$VvF2D1u1Y8n2K1p7u5mRseuP2LxYjqdPj0i5h1ZQxT3wQK0Z0Yl4C',
    );

    await useCase.execute({ token: 'token-hash', password: 'Abcdef12' });

    expect(passwordHasher.hash).toHaveBeenCalledWith('Abcdef12');
    expect(userRepository.update).toHaveBeenCalledWith(user);
    expect(passwordResetTokenRepository.update).toHaveBeenCalledWith(token);
    expect(domainEventMediator.publish).toHaveBeenCalledTimes(1);
  });

  it('should throw when token is invalid', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ token: 'invalid', password: 'Abcdef12' }),
    ).rejects.toBeInstanceOf(InvalidArgumentError);
  });
});
