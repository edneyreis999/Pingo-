import { Op } from 'sequelize';
import { NotFoundError } from '../../../../shared/domain/errors/not-found.error';
import { InvalidArgumentError } from '../../../../shared/domain/errors/invalid-argument.error';
import {
  EmailVerificationToken,
  EmailVerificationTokenId,
} from '../../../domain/email-verification-token.entity';
import { IEmailVerificationTokenRepository } from '../../../domain/auth-token.repository';
import { UserId } from '../../../domain/user.aggregate';
import { EmailVerificationTokenModel } from './email-verification-token.model';
import { EmailVerificationTokenModelMapper } from './email-verification-token-model-mapper';

export class EmailVerificationTokenSequelizeRepository
  implements IEmailVerificationTokenRepository
{
  constructor(
    private readonly tokenModel: typeof EmailVerificationTokenModel,
  ) {}

  async insert(entity: EmailVerificationToken): Promise<void> {
    await this.tokenModel.create(
      EmailVerificationTokenModelMapper.toModel(entity).toJSON(),
    );
  }

  async bulkInsert(entities: EmailVerificationToken[]): Promise<void> {
    await this.tokenModel.bulkCreate(
      entities.map((entity) =>
        EmailVerificationTokenModelMapper.toModel(entity).toJSON(),
      ),
    );
  }

  async update(entity: EmailVerificationToken): Promise<void> {
    const [affectedRows] = await this.tokenModel.update(
      EmailVerificationTokenModelMapper.toModel(entity).toJSON(),
      { where: { token_id: entity.token_id.id } },
    );

    if (affectedRows !== 1) {
      throw new NotFoundError(entity.token_id.id, this.getEntity());
    }
  }

  async delete(token_id: EmailVerificationTokenId): Promise<void> {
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
    entity_id: EmailVerificationTokenId,
  ): Promise<EmailVerificationToken | null> {
    const model = await this.tokenModel.findByPk(entity_id.id);
    return model ? EmailVerificationTokenModelMapper.toEntity(model) : null;
  }

  async findByTokenHash(
    token_hash: string,
  ): Promise<EmailVerificationToken | null> {
    const model = await this.tokenModel.findOne({ where: { token_hash } });
    return model ? EmailVerificationTokenModelMapper.toEntity(model) : null;
  }

  async findAll(): Promise<EmailVerificationToken[]> {
    const models = await this.tokenModel.findAll();
    return models.map((model) =>
      EmailVerificationTokenModelMapper.toEntity(model),
    );
  }

  async findByIds(
    ids: EmailVerificationTokenId[],
  ): Promise<EmailVerificationToken[]> {
    const models = await this.tokenModel.findAll({
      where: {
        token_id: {
          [Op.in]: ids.map((id) => id.id),
        },
      },
    });
    return models.map((model) =>
      EmailVerificationTokenModelMapper.toEntity(model),
    );
  }

  async existsById(ids: EmailVerificationTokenId[]): Promise<{
    exists: EmailVerificationTokenId[];
    not_exists: EmailVerificationTokenId[];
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
      (model) => new EmailVerificationTokenId(model.token_id),
    );
    const missing = ids.filter(
      (id) => !existing.some((existingId) => existingId.equals(id)),
    );

    return {
      exists: existing,
      not_exists: missing,
    };
  }

  getEntity(): new (...args: any[]) => EmailVerificationToken {
    return EmailVerificationToken as unknown as new (
      ...args: any[]
    ) => EmailVerificationToken;
  }
}
