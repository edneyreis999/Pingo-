import { LoadEntityError } from '../../../../shared/domain/validators/validation.error';
import {
  PasswordResetToken,
  PasswordResetTokenId,
} from '../../../domain/password-reset-token.entity';
import { UserId } from '../../../domain/user.aggregate';
import { PasswordResetTokenModel } from './password-reset-token.model';

export class PasswordResetTokenModelMapper {
  static toModel(entity: PasswordResetToken): PasswordResetTokenModel {
    return PasswordResetTokenModel.build({
      token_id: entity.token_id.id,
      user_id: entity.user_id.id,
      token_hash: entity.token_hash,
      expires_at: entity.expires_at,
      consumed_at: entity.consumed_at,
      created_at: entity.created_at,
    });
  }

  static toEntity(model: PasswordResetTokenModel): PasswordResetToken {
    try {
      return PasswordResetToken.restore({
        token_id: new PasswordResetTokenId(model.token_id),
        user_id: new UserId(model.user_id),
        token_hash: model.token_hash,
        expires_at: model.expires_at,
        consumed_at: model.consumed_at,
        created_at: model.created_at,
      });
    } catch (error: any) {
      throw new LoadEntityError([{ passwordResetToken: [error.message] }]);
    }
  }
}
