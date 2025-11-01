import { setupSequelize } from '../../../../../shared/infra/testing/helpers';
import { UserModel } from '../user.model';
import { EmailVerificationTokenModel } from '../email-verification-token.model';
import { PasswordResetTokenModel } from '../password-reset-token.model';
import { UserSequelizeRepository } from '../user-sequelize.repository';
import { EmailVerificationTokenSequelizeRepository } from '../email-verification-token-sequelize.repository';
import { PasswordResetTokenSequelizeRepository } from '../password-reset-token-sequelize.repository';
import { User, UserId } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { EmailVerificationToken } from '../../../../domain/email-verification-token.entity';
import { PasswordResetToken } from '../../../../domain/password-reset-token.entity';
import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';

const bcryptHash =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

describe('Auth Token Sequelize Repositories Integration Test', () => {
  setupSequelize({
    models: [UserModel, EmailVerificationTokenModel, PasswordResetTokenModel],
  });

  let userRepository: UserSequelizeRepository;
  let emailTokenRepository: EmailVerificationTokenSequelizeRepository;
  let passwordTokenRepository: PasswordResetTokenSequelizeRepository;
  let user: User;

  const makeUser = () => {
    const now = new Date();
    return User.restore({
      user_id: new UserId(),
      name: new UserName('Token Owner'),
      email: new UserEmail('owner@example.com'),
      password: new HashedPassword(bcryptHash),
      created_at: now,
      updated_at: now,
      is_email_verified: false,
      email_verified_at: null,
      is_active: true,
      last_login_at: null,
    });
  };

  beforeEach(async () => {
    userRepository = new UserSequelizeRepository(UserModel);
    emailTokenRepository = new EmailVerificationTokenSequelizeRepository(
      EmailVerificationTokenModel,
    );
    passwordTokenRepository = new PasswordResetTokenSequelizeRepository(
      PasswordResetTokenModel,
    );

    user = makeUser();
    await userRepository.insert(user);
  });

  it('should manage email verification tokens lifecycle', async () => {
    const token = EmailVerificationToken.create({
      user_id: user.user_id,
      token_hash: 'hash-email-1',
      expires_at: new Date(Date.now() + 30 * 60 * 1000),
    });

    await emailTokenRepository.insert(token);

    const foundByHash = await emailTokenRepository.findByTokenHash(
      token.token_hash,
    );
    expect(foundByHash?.token_id.equals(token.token_id)).toBe(true);

    token.markAsConsumed(new Date());
    await emailTokenRepository.update(token);

    const found = await emailTokenRepository.findById(token.token_id);
    expect(found?.isConsumed()).toBe(true);

    await emailTokenRepository.delete(token.token_id);
    await expect(
      emailTokenRepository.findById(token.token_id),
    ).resolves.toBeNull();
  });

  it('should delete email verification tokens by user id', async () => {
    const tokenA = EmailVerificationToken.create({
      user_id: user.user_id,
      token_hash: 'hash-email-2',
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
    });
    const tokenB = EmailVerificationToken.create({
      user_id: user.user_id,
      token_hash: 'hash-email-3',
      expires_at: new Date(Date.now() + 20 * 60 * 1000),
    });

    await emailTokenRepository.bulkInsert([tokenA, tokenB]);

    await emailTokenRepository.deleteByUserId(user.user_id);

    const remaining = await emailTokenRepository.findAll();
    expect(remaining).toHaveLength(0);
  });

  it('should throw when email verification token not found on update', async () => {
    const token = EmailVerificationToken.create({
      user_id: user.user_id,
      token_hash: 'hash-email-missing',
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
    });

    await expect(emailTokenRepository.update(token)).rejects.toThrow(
      new NotFoundError(token.token_id.id, EmailVerificationToken),
    );
  });

  it('should manage password reset tokens and validate activity', async () => {
    const activeToken = PasswordResetToken.create({
      user_id: user.user_id,
      token_hash: 'hash-reset-active',
      expires_at: new Date(Date.now() + 60 * 60 * 1000),
    });
    const expiredToken = PasswordResetToken.create({
      user_id: user.user_id,
      token_hash: 'hash-reset-expired',
      expires_at: new Date(Date.now() - 60 * 1000),
    });

    await passwordTokenRepository.bulkInsert([activeToken, expiredToken]);

    const found =
      await passwordTokenRepository.findActiveByTokenHash('hash-reset-active');
    expect(found?.token_id.equals(activeToken.token_id)).toBe(true);

    const notFound =
      await passwordTokenRepository.findActiveByTokenHash('hash-reset-expired');
    expect(notFound).toBeNull();

    activeToken.markAsConsumed(new Date());
    await passwordTokenRepository.update(activeToken);

    const consumed = await passwordTokenRepository.findById(
      activeToken.token_id,
    );
    expect(consumed?.isConsumed()).toBe(true);

    await passwordTokenRepository.delete(activeToken.token_id);
    await expect(
      passwordTokenRepository.findById(activeToken.token_id),
    ).resolves.toBeNull();
  });

  it('should throw when deleting non-existent password reset token', async () => {
    const missingId = PasswordResetToken.create({
      user_id: user.user_id,
      token_hash: 'hash-reset-missing',
      expires_at: new Date(Date.now() + 1000),
    }).token_id;

    await expect(passwordTokenRepository.delete(missingId)).rejects.toThrow(
      new NotFoundError(missingId.id, PasswordResetToken),
    );
  });

  it('should delete password reset tokens by user id', async () => {
    const token = PasswordResetToken.create({
      user_id: user.user_id,
      token_hash: 'hash-reset-owner',
      expires_at: new Date(Date.now() + 30 * 60 * 1000),
    });

    await passwordTokenRepository.insert(token);
    await passwordTokenRepository.deleteByUserId(user.user_id);

    const remaining = await passwordTokenRepository.findAll();
    expect(remaining).toHaveLength(0);
  });
});
