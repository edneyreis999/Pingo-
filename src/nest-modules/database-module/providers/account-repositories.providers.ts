import { Provider } from '@nestjs/common';
import { UserModel } from '../../../core/account/infra/db/sequelize/user.model';
import { EmailVerificationTokenModel } from '../../../core/account/infra/db/sequelize/email-verification-token.model';
import { PasswordResetTokenModel } from '../../../core/account/infra/db/sequelize/password-reset-token.model';
import { UserSequelizeRepository } from '../../../core/account/infra/db/sequelize/user-sequelize.repository';
import { EmailVerificationTokenSequelizeRepository } from '../../../core/account/infra/db/sequelize/email-verification-token-sequelize.repository';
import { PasswordResetTokenSequelizeRepository } from '../../../core/account/infra/db/sequelize/password-reset-token-sequelize.repository';

export const AccountRepositoryTokens = {
  USER_REPOSITORY: 'UserRepository',
  EMAIL_VERIFICATION_TOKEN_REPOSITORY: 'EmailVerificationTokenRepository',
  PASSWORD_RESET_TOKEN_REPOSITORY: 'PasswordResetTokenRepository',
} as const;

export const AccountRepositoriesProviders: Provider[] = [
  {
    provide: AccountRepositoryTokens.USER_REPOSITORY,
    useFactory: () => new UserSequelizeRepository(UserModel),
  },
  {
    provide: AccountRepositoryTokens.EMAIL_VERIFICATION_TOKEN_REPOSITORY,
    useFactory: () =>
      new EmailVerificationTokenSequelizeRepository(
        EmailVerificationTokenModel,
      ),
  },
  {
    provide: AccountRepositoryTokens.PASSWORD_RESET_TOKEN_REPOSITORY,
    useFactory: () =>
      new PasswordResetTokenSequelizeRepository(PasswordResetTokenModel),
  },
];
