import { IRepository } from '../../shared/domain/repository/repository-interface';
import {
  EmailVerificationToken,
  EmailVerificationTokenId,
} from './email-verification-token.entity';
import {
  PasswordResetToken,
  PasswordResetTokenId,
} from './password-reset-token.entity';
import { UserId } from './user.aggregate';

export interface IEmailVerificationTokenRepository
  extends IRepository<EmailVerificationToken, EmailVerificationTokenId> {
  findByTokenHash(token_hash: string): Promise<EmailVerificationToken | null>;
  deleteByUserId(user_id: UserId): Promise<void>;
}

export interface IPasswordResetTokenRepository
  extends IRepository<PasswordResetToken, PasswordResetTokenId> {
  findActiveByTokenHash(token_hash: string): Promise<PasswordResetToken | null>;
  deleteByUserId(user_id: UserId): Promise<void>;
}
