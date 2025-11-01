import { Op } from 'sequelize';
import { NotFoundError } from '../../../../shared/domain/errors/not-found.error';
import { InvalidArgumentError } from '../../../../shared/domain/errors/invalid-argument.error';
import {
  PasswordResetToken,
  PasswordResetTokenId,
} from '../../../domain/password-reset-token.entity';
import { IPasswordResetTokenRepository } from '../../../domain/auth-token.repository';
import { UserId } from '../../../domain/user.aggregate';
import { PasswordResetTokenModel } from './password-reset-token.model';
import { PasswordResetTokenModelMapper } from './password-reset-token-model-mapper';

export class PasswordResetTokenSequelizeRepository
  implements IPasswordResetTokenRepository
{
  constructor(private readonly tokenModel: typeof PasswordResetTokenModel) {}

  async insert(entity: PasswordResetToken): Promise<void> {
    await this.tokenModel.create(
      PasswordResetTokenModelMapper.toModel(entity).toJSON(),
    );
  }

  async bulkInsert(entities: PasswordResetToken[]): Promise<void> {
    await this.tokenModel.bulkCreate(
      entities.map((entity) =>
        PasswordResetTokenModelMapper.toModel(entity).toJSON(),
      ),
    );
  }

  async update(entity: PasswordResetToken): Promise<void> {
    const [affectedRows] = await this.tokenModel.update(
      PasswordResetTokenModelMapper.toModel(entity).toJSON(),
      { where: { token_id: entity.token_id.id } },
    );

    if (affectedRows !== 1) {
      throw new NotFoundError(entity.token_id.id, this.getEntity());
    }
  }

  async delete(token_id: PasswordResetTokenId): Promise<void> {
    const affectedRows = await this.tokenModel.destroy({
      where: { token_id: token_id.id },
    });

    if (affectedRows !== 1) {
      throw new NotFoundError(token_id.id, this.getEntity());
    }
  }

  async deleteByUserId(user_id: UserId): Promise<void> {
    await this.tokenModel.destroy({ where: { user_id: user_id.id } });
  }

  async findById(
    entity_id: PasswordResetTokenId,
  ): Promise<PasswordResetToken | null> {
    const model = await this.tokenModel.findByPk(entity_id.id);
    return model ? PasswordResetTokenModelMapper.toEntity(model) : null;
  }

  async findActiveByTokenHash(
    token_hash: string,
  ): Promise<PasswordResetToken | null> {
    const now = new Date();
    const model = await this.tokenModel.findOne({
      where: {
        token_hash,
        consumed_at: null,
        expires_at: {
          [Op.gt]: now,
        },
      },
    });
    return model ? PasswordResetTokenModelMapper.toEntity(model) : null;
  }

  async findAll(): Promise<PasswordResetToken[]> {
    const models = await this.tokenModel.findAll();
    return models.map((model) => PasswordResetTokenModelMapper.toEntity(model));
  }

  async findByIds(ids: PasswordResetTokenId[]): Promise<PasswordResetToken[]> {
    const models = await this.tokenModel.findAll({
      where: {
        token_id: {
          [Op.in]: ids.map((id) => id.id),
        },
      },
    });
    return models.map((model) => PasswordResetTokenModelMapper.toEntity(model));
  }

  async existsById(ids: PasswordResetTokenId[]): Promise<{
    exists: PasswordResetTokenId[];
    not_exists: PasswordResetTokenId[];
  }> {
    if (!ids.length) {
      throw new InvalidArgumentError(
        'ids must be an array with at least one element',
      );
    }

    const models = await this.tokenModel.findAll({
      attributes: ['token_id'],
      where: {
        token_id: {
          [Op.in]: ids.map((id) => id.id),
        },
      },
    });

    const existing = models.map(
      (model) => new PasswordResetTokenId(model.token_id),
    );
    const missing = ids.filter(
      (id) => !existing.some((existingId) => existingId.equals(id)),
    );

    return {
      exists: existing,
      not_exists: missing,
    };
  }

  getEntity(): new (...args: any[]) => PasswordResetToken {
    return PasswordResetToken as unknown as new (
      ...args: any[]
    ) => PasswordResetToken;
  }
}
