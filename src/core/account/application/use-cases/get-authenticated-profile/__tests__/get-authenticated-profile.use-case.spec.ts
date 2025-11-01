import { GetAuthenticatedProfileUseCase } from '../get-authenticated-profile.use-case';
import { IUserRepository } from '../../../../domain/user.repository';
import { User, UserId } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

const HASHED_PASSWORD =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

const createUser = () => {
  const now = new Date('2024-01-01T12:00:00Z');
  return User.restore({
    user_id: new UserId(),
    name: new UserName('Profile User'),
    email: new UserEmail('profile@example.com'),
    password: new HashedPassword(HASHED_PASSWORD),
    is_email_verified: true,
    email_verified_at: now,
    is_active: true,
    created_at: now,
    updated_at: now,
    last_login_at: now,
  });
};

describe('GetAuthenticatedProfileUseCase', () => {
  it('should return user profile when found', async () => {
    const user = createUser();
    const userRepository = {
      findById: jest.fn().mockResolvedValue(user),
    } as unknown as jest.Mocked<IUserRepository>;

    const useCase = new GetAuthenticatedProfileUseCase(userRepository);

    const output = await useCase.execute({ user_id: user.user_id.id });

    expect(output.email).toBe('profile@example.com');
    expect(userRepository.findById).toHaveBeenCalled();
  });

  it('should throw when user does not exist', async () => {
    const userRepository = {
      findById: jest.fn().mockResolvedValue(null),
    } as unknown as jest.Mocked<IUserRepository>;

    const useCase = new GetAuthenticatedProfileUseCase(userRepository);

    const missingId = new UserId().id;

    await expect(
      useCase.execute({ user_id: missingId }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
