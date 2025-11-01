import { RegisterUserUseCase } from '../register-user.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { PasswordHasher } from '../../../gateways/password-hasher.gateway';
import { RandomTokenGenerator } from '../../../gateways/token-generator.gateway';
import { IEmailVerificationTokenRepository } from '../../../../domain/auth-token.repository';
import { AuthNotificationGateway } from '../../../gateways/auth-notification.gateway';
import { DomainEventMediator } from '../../../../../shared/domain/events/domain-event-mediator';
import { ConflictError } from '../../../../../shared/domain/errors/conflict.error';
import { InvalidArgumentError } from '../../../../../shared/domain/errors/invalid-argument.error';
import { User } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { EmailVerificationToken } from '../../../../domain/email-verification-token.entity';

describe('RegisterUserUseCase', () => {
  const setup = () => {
    const userRepository = {
      findByEmail: jest.fn(),
      insert: jest.fn(),
    } as unknown as jest.Mocked<IUserRepository>;

    const passwordHasher = {
      hash: jest.fn(),
      compare: jest.fn(),
    } as unknown as jest.Mocked<PasswordHasher>;

    const tokenGenerator = {
      generate: jest.fn(),
      hash: jest.fn(),
    } as unknown as jest.Mocked<RandomTokenGenerator>;

    const emailVerificationTokenRepository = {
      insert: jest.fn(),
      deleteByUserId: jest.fn(),
    } as unknown as jest.Mocked<IEmailVerificationTokenRepository>;

    const notificationGateway = {
      sendVerificationEmail: jest.fn(),
      sendPasswordResetEmail: jest.fn(),
    } as unknown as jest.Mocked<AuthNotificationGateway>;

    const domainEventMediator = {
      publish: jest.fn(),
      publishIntegrationEvents: jest.fn(),
    } as unknown as jest.Mocked<DomainEventMediator>;

    const useCase = new RegisterUserUseCase(
      userRepository,
      passwordHasher,
      tokenGenerator,
      emailVerificationTokenRepository,
      notificationGateway,
      domainEventMediator,
    );

    return {
      useCase,
      userRepository,
      passwordHasher,
      tokenGenerator,
      emailVerificationTokenRepository,
      notificationGateway,
      domainEventMediator,
    };
  };

  it('should register a new user, generate verification token and notify', async () => {
    const {
      useCase,
      userRepository,
      passwordHasher,
      tokenGenerator,
      emailVerificationTokenRepository,
      notificationGateway,
      domainEventMediator,
    } = setup();

    passwordHasher.hash.mockResolvedValue(
      '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6',
    );
    tokenGenerator.generate.mockResolvedValue({
      token: 'plain-token',
      token_hash: 'hashed-token',
      expires_at: new Date('2024-01-01T12:00:00Z'),
    });

    const output = await useCase.execute({
      name: 'Maria Example',
      email: 'maria@example.com',
      password: 'Abcdef12',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith(
      expect.any(UserEmail),
    );
    expect(passwordHasher.hash).toHaveBeenCalledWith('Abcdef12');
    expect(userRepository.insert).toHaveBeenCalledTimes(1);
    expect(
      emailVerificationTokenRepository.deleteByUserId,
    ).toHaveBeenCalledTimes(1);
    expect(emailVerificationTokenRepository.insert).toHaveBeenCalledWith(
      expect.any(EmailVerificationToken),
    );
    expect(notificationGateway.sendVerificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ verificationToken: 'plain-token' }),
    );
    expect(domainEventMediator.publish).toHaveBeenCalledTimes(1);
    expect(domainEventMediator.publishIntegrationEvents).toHaveBeenCalledTimes(
      1,
    );

    expect(output.user.email).toBe('maria@example.com');
    expect(output.user.is_email_verified).toBe(false);
  });

  it('should reject duplicated email', async () => {
    const { useCase, userRepository } = setup();

    const existingUser = User.register({
      name: new UserName('Existing User'),
      email: new UserEmail('existing@example.com'),
      password: new HashedPassword(
        '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6',
      ),
    });
    userRepository.findByEmail.mockResolvedValueOnce(existingUser);

    await expect(
      useCase.execute({
        name: 'Another User',
        email: 'existing@example.com',
        password: 'Abcdef12',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('should validate password strength', async () => {
    const { useCase, userRepository } = setup();

    await expect(
      useCase.execute({
        name: 'Weak Password',
        email: 'weak@example.com',
        password: 'weak',
      }),
    ).rejects.toBeInstanceOf(InvalidArgumentError);

    expect(userRepository.insert).not.toHaveBeenCalled();
  });
});
