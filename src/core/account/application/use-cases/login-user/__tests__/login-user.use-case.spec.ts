import { LoginUserUseCase } from '../login-user.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { PasswordHasher } from '../../../gateways/password-hasher.gateway';
import { JwtTokenManager } from '../../../gateways/jwt-token-manager.gateway';
import { DomainEventMediator } from '../../../../../shared/domain/events/domain-event-mediator';
import { User } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { AuthenticationError } from '../../../../../shared/domain/errors/authentication.error';
import { ForbiddenError } from '../../../../../shared/domain/errors/forbidden.error';

const HASHED_PASSWORD =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

const createUser = (verified = true) => {
  const user = User.register({
    name: new UserName('Login User'),
    email: new UserEmail('login@example.com'),
    password: new HashedPassword(HASHED_PASSWORD),
  });
  if (verified) {
    user.markEmailAsVerified(new Date());
  }
  return user;
};

describe('LoginUserUseCase', () => {
  const setup = (user?: User) => {
    const userRepository = {
      findByEmail: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    const passwordHasher = {
      compare: jest.fn(),
    } as unknown as jest.Mocked<PasswordHasher>;

    const jwtTokenManager = {
      signAccessToken: jest.fn(),
      signRefreshToken: jest.fn(),
    } as unknown as jest.Mocked<JwtTokenManager>;

    const domainEventMediator = {
      publish: jest.fn(),
      publishIntegrationEvents: jest.fn(),
    } as unknown as jest.Mocked<DomainEventMediator>;

    if (user) {
      userRepository.findByEmail.mockResolvedValue(user);
    }

    const useCase = new LoginUserUseCase(
      userRepository,
      passwordHasher,
      jwtTokenManager,
      domainEventMediator,
    );

    return {
      useCase,
      userRepository,
      passwordHasher,
      jwtTokenManager,
      domainEventMediator,
    };
  };

  it('should authenticate user and return tokens', async () => {
    const user = createUser(true);
    const {
      useCase,
      userRepository,
      passwordHasher,
      jwtTokenManager,
      domainEventMediator,
    } = setup(user);

    passwordHasher.compare.mockResolvedValue(true);
    jwtTokenManager.signAccessToken.mockResolvedValue({
      token: 'access',
      expires_in: 900,
    });
    jwtTokenManager.signRefreshToken.mockResolvedValue({
      token: 'refresh',
      expires_in: 604800,
    });

    const output = await useCase.execute({
      email: 'login@example.com',
      password: 'Abcdef12',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith(
      expect.any(UserEmail),
    );
    expect(passwordHasher.compare).toHaveBeenCalledWith(
      'Abcdef12',
      HASHED_PASSWORD,
    );
    expect(domainEventMediator.publish).toHaveBeenCalledTimes(1);
    expect(output.access_token).toBe('access');
    expect(output.refresh_token).toBe('refresh');
  });

  it('should throw when credentials are invalid', async () => {
    const user = createUser(true);
    const { useCase, passwordHasher } = setup(user);
    passwordHasher.compare.mockResolvedValue(false);

    await expect(
      useCase.execute({ email: 'login@example.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });

  it('should throw when email not verified', async () => {
    const user = createUser(false);
    const { useCase, passwordHasher, userRepository } = setup(user);
    passwordHasher.compare.mockResolvedValue(true);

    await expect(
      useCase.execute({ email: 'login@example.com', password: 'Abcdef12' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(userRepository.update).not.toHaveBeenCalled();
  });
});
