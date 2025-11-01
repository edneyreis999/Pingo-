import { LoadEntityError } from '../../../../shared/domain/validators/validation.error';
import {
  EmailVerificationToken,
  EmailVerificationTokenId,
} from '../../../domain/email-verification-token.entity';
import { UserId } from '../../../domain/user.aggregate';
import { EmailVerificationTokenModel } from './email-verification-token.model';

export class EmailVerificationTokenModelMapper {
  static toModel(entity: EmailVerificationToken): EmailVerificationTokenModel {
    return EmailVerificationTokenModel.build({
      token_id: entity.token_id.id,
      user_id: entity.user_id.id,
      token_hash: entity.token_hash,
      expires_at: entity.expires_at,
      consumed_at: entity.consumed_at,
      created_at: entity.created_at,
    });
  }

  static toEntity(model: EmailVerificationTokenModel): EmailVerificationToken {
    try {
      return EmailVerificationToken.restore({
        token_id: new EmailVerificationTokenId(model.token_id),
        user_id: new UserId(model.user_id),
        token_hash: model.token_hash,
        expires_at: model.expires_at,
        consumed_at: model.consumed_at,
        created_at: model.created_at,
      });
    } catch (error: any) {
      throw new LoadEntityError([{ emailVerificationToken: [error.message] }]);
    }
  }
}
