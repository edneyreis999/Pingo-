import { InvalidArgumentError } from '../../../shared/domain/errors/invalid-argument.error';
import {
  EmailVerificationToken,
  EmailVerificationTokenId,
} from '../email-verification-token.entity';
import {
  PasswordResetToken,
  PasswordResetTokenId,
} from '../password-reset-token.entity';
import { UserId } from '../user.aggregate';

describe('Auth Token Entities', () => {
  const userId = new UserId();
  const tokenHash =
    '2c26b46b68ffc68ff99b453c1d30413413422b4c6f' + 'cff7c7f6f8ed6efbdfd7ca'; // pretend sha256 hex

  describe('EmailVerificationToken', () => {
    it('should create token with defaults', () => {
      const expires_at = new Date(Date.now() + 15 * 60 * 1000);
      const token = EmailVerificationToken.create({
        user_id: userId,
        token_hash: tokenHash,
        expires_at,
      });

      expect(token.token_id).toBeInstanceOf(EmailVerificationTokenId);
      expect(token.user_id.equals(userId)).toBe(true);
      expect(token.token_hash).toBe(tokenHash);
      expect(token.expires_at).toEqual(expires_at);
      expect(token.created_at).toBeInstanceOf(Date);
      expect(token.consumed_at).toBeNull();
      expect(token.isConsumed()).toBe(false);
    });

    it('should mark token as consumed', () => {
      const token = EmailVerificationToken.create({
        user_id: userId,
        token_hash: tokenHash,
        expires_at: new Date(Date.now() + 15 * 60 * 1000),
      });
      const consumedAt = new Date();

      token.markAsConsumed(consumedAt);

      expect(token.consumed_at).toEqual(consumedAt);
      expect(token.isConsumed()).toBe(true);
    });

    it('should detect expiration', () => {
      const expires_at = new Date(Date.now() - 1);
      const token = EmailVerificationToken.create({
        user_id: userId,
        token_hash: tokenHash,
        expires_at,
      });

      expect(token.isExpired()).toBe(true);
    });

    it('should reject blank token hash', () => {
      expect(() =>
        EmailVerificationToken.create({
          user_id: userId,
          token_hash: '  ',
          expires_at: new Date(Date.now() + 1_000),
        }),
      ).toThrow(new InvalidArgumentError('Invalid token hash'));
    });
  });

  describe('PasswordResetToken', () => {
    it('should create token and handle consumption', () => {
      const expires_at = new Date(Date.now() + 60 * 60 * 1000);
      const token = PasswordResetToken.create({
        user_id: userId,
        token_hash: tokenHash,
        expires_at,
      });

      expect(token.token_id).toBeInstanceOf(PasswordResetTokenId);
      expect(token.isExpired()).toBe(false);
      expect(token.isConsumed()).toBe(false);

      const consumedAt = new Date();
      token.markAsConsumed(consumedAt);

      expect(token.isConsumed()).toBe(true);
      expect(token.consumed_at).toEqual(consumedAt);
    });
  });
});
