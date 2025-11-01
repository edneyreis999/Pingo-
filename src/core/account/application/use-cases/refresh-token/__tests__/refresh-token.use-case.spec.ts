import { RefreshTokenUseCase } from '../refresh-token.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { JwtTokenManager } from '../../../gateways/jwt-token-manager.gateway';
import { DomainEventMediator } from '../../../../../shared/domain/events/domain-event-mediator';
import { User } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { AuthenticationError } from '../../../../../shared/domain/errors/authentication.error';

const HASHED_PASSWORD =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

const createUser = () => {
  const user = User.register({
    name: new UserName('Refresh User'),
    email: new UserEmail('refresh@example.com'),
    password: new HashedPassword(HASHED_PASSWORD),
  });
  user.markEmailAsVerified(new Date());
  return user;
};

describe('RefreshTokenUseCase', () => {
  const setup = (user?: User) => {
    const userRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    const jwtTokenManager = {
      verifyRefreshToken: jest.fn(),
      signAccessToken: jest.fn(),
      signRefreshToken: jest.fn(),
    } as unknown as jest.Mocked<JwtTokenManager>;

    const domainEventMediator = {
      publish: jest.fn(),
      publishIntegrationEvents: jest.fn(),
    } as unknown as jest.Mocked<DomainEventMediator>;

    if (user) {
      userRepository.findById.mockResolvedValue(user);
    }

    const useCase = new RefreshTokenUseCase(
      userRepository,
      jwtTokenManager,
      domainEventMediator,
    );

    return {
      useCase,
      userRepository,
      jwtTokenManager,
      domainEventMediator,
    };
  };

  it('should issue new tokens when refresh token is valid', async () => {
    const user = createUser();
    const { useCase, jwtTokenManager, domainEventMediator } = setup(user);

    jwtTokenManager.verifyRefreshToken.mockResolvedValue({
      sub: user.user_id.id,
      email: user.email.value,
      name: user.name.value,
      is_email_verified: true,
    });

    jwtTokenManager.signAccessToken.mockResolvedValue({
      token: 'new-access',
      expires_in: 900,
    });
    jwtTokenManager.signRefreshToken.mockResolvedValue({
      token: 'new-refresh',
      expires_in: 604800,
    });

    const output = await useCase.execute({ refresh_token: 'valid' });

    expect(output.access_token).toBe('new-access');
    expect(output.refresh_token).toBe('new-refresh');
    expect(domainEventMediator.publish).toHaveBeenCalledTimes(1);
  });

  it('should throw when refresh token verification fails', async () => {
    const { useCase, jwtTokenManager } = setup();
    jwtTokenManager.verifyRefreshToken.mockRejectedValue(new Error('invalid'));

    await expect(
      useCase.execute({ refresh_token: 'invalid' }),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });

  it('should throw when user is not verified', async () => {
    const user = createUser();
    Object.defineProperty(user, 'is_email_verified', { get: () => false });
    const { useCase, jwtTokenManager, userRepository } = setup(user as User);
    jwtTokenManager.verifyRefreshToken.mockResolvedValue({
      sub: user.user_id.id,
    });
    userRepository.findById.mockResolvedValue(user as User);

    await expect(
      useCase.execute({ refresh_token: 'valid' }),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });
});
