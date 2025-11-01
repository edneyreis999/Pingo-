import { Op, Order, WhereOptions } from 'sequelize';
import { NotFoundError } from '../../../../shared/domain/errors/not-found.error';
import { InvalidArgumentError } from '../../../../shared/domain/errors/invalid-argument.error';
import { SortDirection } from '../../../../shared/domain/repository/search-params';
import { User, UserId } from '../../../domain/user.aggregate';
import {
  IUserRepository,
  UserFilter,
  UserSearchParams,
  UserSearchResult,
} from '../../../domain/user.repository';
import { UserEmail } from '../../../../shared/domain/value-objects/user-email.vo';
import { UserModel } from './user.model';
import { UserModelMapper } from './user-model-mapper';

export class UserSequelizeRepository implements IUserRepository {
  sortableFields: string[] = ['name', 'email', 'created_at', 'updated_at'];

  constructor(private readonly userModel: typeof UserModel) {}

  async insert(entity: User): Promise<void> {
    const modelProps = UserModelMapper.toModel(entity).toJSON();
    await this.userModel.create(modelProps);
  }

  async bulkInsert(entities: User[]): Promise<void> {
    const modelsProps = entities.map((entity) =>
      UserModelMapper.toModel(entity).toJSON(),
    );
    await this.userModel.bulkCreate(modelsProps);
  }

  async update(entity: User): Promise<void> {
    const [affectedRows] = await this.userModel.update(
      UserModelMapper.toModel(entity).toJSON(),
      { where: { user_id: entity.user_id.id } },
    );

    if (affectedRows !== 1) {
      throw new NotFoundError(entity.user_id.id, this.getEntity());
    }
  }

  async delete(user_id: UserId): Promise<void> {
    const affectedRows = await this.userModel.destroy({
      where: { user_id: user_id.id },
    });

    if (affectedRows !== 1) {
      throw new NotFoundError(user_id.id, this.getEntity());
    }
  }

  async findById(entity_id: UserId): Promise<User | null> {
    const model = await this.userModel.findByPk(entity_id.id);
    return model ? UserModelMapper.toEntity(model) : null;
  }

  async findAll(): Promise<User[]> {
    const models = await this.userModel.findAll();
    return models.map((model) => UserModelMapper.toEntity(model));
  }

  async findByIds(ids: UserId[]): Promise<User[]> {
    const models = await this.userModel.findAll({
      where: {
        user_id: {
          [Op.in]: ids.map((id) => id.id),
        },
      },
    });
    return models.map((model) => UserModelMapper.toEntity(model));
  }

  async existsById(
    ids: UserId[],
  ): Promise<{ exists: UserId[]; not_exists: UserId[] }> {
    if (!ids.length) {
      throw new InvalidArgumentError(
        'ids must be an array with at least one element',
      );
    }

    const existingModels = await this.userModel.findAll({
      attributes: ['user_id'],
      where: {
        user_id: {
          [Op.in]: ids.map((id) => id.id),
        },
      },
    });

    const existingIds = existingModels.map(
      (model) => new UserId(model.user_id),
    );
    const missingIds = ids.filter(
      (id) => !existingIds.some((existing) => existing.equals(id)),
    );

    return {
      exists: existingIds,
      not_exists: missingIds,
    };
  }

  async search(props: UserSearchParams): Promise<UserSearchResult> {
    const where = this.buildWhere(props.filter);
    const offset = (props.page - 1) * props.per_page;
    const limit = props.per_page;

    const { rows, count } = await this.userModel.findAndCountAll({
      ...(where && { where }),
      order: this.buildOrder(props.sort, props.sort_dir),
      offset,
      limit,
    });

    return new UserSearchResult({
      items: rows.map((model) => UserModelMapper.toEntity(model)),
      total: count,
      current_page: props.page,
      per_page: props.per_page,
    });
  }

  async findByEmail(email: UserEmail): Promise<User | null> {
    const model = await this.userModel.findOne({
      where: { email: email.value },
    });
    return model ? UserModelMapper.toEntity(model) : null;
  }

  getEntity(): new (...args: any[]) => User {
    return User;
  }

  private buildWhere(
    filter: UserFilter | null,
  ): WhereOptions<UserModel> | null {
    if (!filter) {
      return null;
    }

    const where: WhereOptions<UserModel> = {};

    if (filter.name) {
      where.name = { [Op.like]: `%${filter.name}%` };
    }

    if (filter.email) {
      where.email = filter.email.toLowerCase();
    }

    if (filter.is_active !== null && filter.is_active !== undefined) {
      where.is_active = filter.is_active;
    }

    if (
      filter.is_email_verified !== null &&
      filter.is_email_verified !== undefined
    ) {
      where.is_email_verified = filter.is_email_verified;
    }

    return Object.keys(where).length ? where : null;
  }

  private buildOrder(
    sort: string | null,
    sort_dir: SortDirection | null,
  ): Order {
    if (sort && this.sortableFields.includes(sort)) {
      return [[sort, sort_dir ?? 'asc']] as Order;
    }
    return [['created_at', 'desc']] as Order;
  }
}
