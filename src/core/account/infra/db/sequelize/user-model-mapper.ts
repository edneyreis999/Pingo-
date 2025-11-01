import { LoadEntityError } from '../../../../shared/domain/validators/validation.error';
import { HashedPassword } from '../../../../shared/domain/value-objects/hashed-password.vo';
import { UserEmail } from '../../../../shared/domain/value-objects/user-email.vo';
import { UserName } from '../../../../shared/domain/value-objects/user-name.vo';
import { User, UserId } from '../../../domain/user.aggregate';
import { UserModel } from './user.model';

export class UserModelMapper {
  static toModel(entity: User): UserModel {
    return UserModel.build({
      user_id: entity.user_id.id,
      name: entity.name.value,
      email: entity.email.value,
      password: entity.password.value,
      is_email_verified: entity.is_email_verified,
      email_verified_at: entity.email_verified_at,
      is_active: entity.is_active,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
      last_login_at: entity.last_login_at,
    });
  }

  static toEntity(model: UserModel): User {
    try {
      return User.restore({
        user_id: new UserId(model.user_id),
        name: new UserName(model.name),
        email: new UserEmail(model.email),
        password: new HashedPassword(model.password),
        is_email_verified: model.is_email_verified,
        email_verified_at: model.email_verified_at,
        is_active: model.is_active,
        created_at: model.created_at,
        updated_at: model.updated_at,
        last_login_at: model.last_login_at,
      });
    } catch (error: any) {
      throw new LoadEntityError([{ user: [error.message] }]);
    }
  }
}
