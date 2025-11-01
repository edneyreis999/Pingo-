import { ForgotPasswordUseCase } from '../forgot-password.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { RandomTokenGenerator } from '../../../gateways/token-generator.gateway';
import { IPasswordResetTokenRepository } from '../../../../domain/auth-token.repository';
import { AuthNotificationGateway } from '../../../gateways/auth-notification.gateway';
import { DomainEventMediator } from '../../../../../shared/domain/events/domain-event-mediator';
import { User } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';

const HASHED_PASSWORD =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

const createUser = () =>
  User.register({
    name: new UserName('Forgot User'),
    email: new UserEmail('forgot@example.com'),
    password: new HashedPassword(HASHED_PASSWORD),
  });

describe('ForgotPasswordUseCase', () => {
  const setup = (user?: User) => {
    const userRepository = {
      findByEmail: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    const tokenGenerator = {
      generate: jest.fn(),
      hash: jest.fn(),
    } as unknown as jest.Mocked<RandomTokenGenerator>;

    const passwordResetTokenRepository = {
      insert: jest.fn(),
      deleteByUserId: jest.fn(),
    } as unknown as jest.Mocked<IPasswordResetTokenRepository>;

    const notificationGateway = {
      sendPasswordResetEmail: jest.fn(),
      sendVerificationEmail: jest.fn(),
    } as unknown as jest.Mocked<AuthNotificationGateway>;

    const domainEventMediator = {
      publish: jest.fn(),
      publishIntegrationEvents: jest.fn(),
    } as unknown as jest.Mocked<DomainEventMediator>;

    if (user) {
      userRepository.findByEmail.mockResolvedValue(user);
    }

    const useCase = new ForgotPasswordUseCase(
      userRepository,
      tokenGenerator,
      passwordResetTokenRepository,
      notificationGateway,
      domainEventMediator,
    );

    return {
      useCase,
      userRepository,
      tokenGenerator,
      passwordResetTokenRepository,
      notificationGateway,
      domainEventMediator,
    };
  };

  it('should generate reset token and notify user when exists', async () => {
    const user = createUser();
    const {
      useCase,
      tokenGenerator,
      passwordResetTokenRepository,
      notificationGateway,
      domainEventMediator,
    } = setup(user);

    tokenGenerator.generate.mockResolvedValue({
      token: 'reset-token',
      token_hash: 'reset-hash',
      expires_at: new Date('2024-01-01T12:00:00Z'),
    });

    await useCase.execute({ email: 'forgot@example.com' });

    expect(tokenGenerator.generate).toHaveBeenCalled();
    expect(passwordResetTokenRepository.deleteByUserId).toHaveBeenCalledWith(
      user.user_id,
    );
    expect(passwordResetTokenRepository.insert).toHaveBeenCalled();
    expect(notificationGateway.sendPasswordResetEmail).toHaveBeenCalledWith(
      expect.objectContaining({ resetToken: 'reset-token' }),
    );
    expect(domainEventMediator.publish).toHaveBeenCalledTimes(1);
  });

  it('should be noop when email does not exist', async () => {
    const { useCase, passwordResetTokenRepository, notificationGateway } =
      setup();

    await useCase.execute({ email: 'unknown@example.com' });

    expect(passwordResetTokenRepository.insert).not.toHaveBeenCalled();
    expect(notificationGateway.sendPasswordResetEmail).not.toHaveBeenCalled();
  });
});
