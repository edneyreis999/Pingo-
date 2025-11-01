import { setupSequelize } from '../../../../../shared/infra/testing/helpers';
import { UserSequelizeRepository } from '../user-sequelize.repository';
import { UserModel } from '../user.model';
import { User, UserId } from '../../../../domain/user.aggregate';
import { UserName } from '../../../../../shared/domain/value-objects/user-name.vo';
import { UserEmail } from '../../../../../shared/domain/value-objects/user-email.vo';
import { HashedPassword } from '../../../../../shared/domain/value-objects/hashed-password.vo';
import { NotFoundError } from '../../../../../shared/domain/errors/not-found.error';
import {
  UserSearchParams,
  UserSearchResult,
} from '../../../../domain/user.repository';

const bcryptHash =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

describe('UserSequelizeRepository Integration Test', () => {
  setupSequelize({ models: [UserModel] });
  let repository: UserSequelizeRepository;

  beforeEach(() => {
    repository = new UserSequelizeRepository(UserModel);
  });

  const makeUser = (
    overrides: Partial<ConstructorParameters<typeof User>[0]> = {},
  ) => {
    const now = overrides.created_at ?? new Date();
    return User.restore({
      user_id: overrides.user_id ?? new UserId(),
      name: overrides.name ?? new UserName('Alice Example'),
      email: overrides.email ?? new UserEmail('alice@example.com'),
      password: overrides.password ?? new HashedPassword(bcryptHash),
      is_email_verified: overrides.is_email_verified ?? false,
      email_verified_at: overrides.email_verified_at ?? null,
      is_active: overrides.is_active ?? true,
      created_at: now,
      updated_at: overrides.updated_at ?? now,
      last_login_at: overrides.last_login_at ?? null,
    });
  };

  it('should insert and retrieve a user', async () => {
    const user = makeUser();

    await repository.insert(user);
    const found = await repository.findById(user.user_id);

    expect(found?.toJSON()).toStrictEqual(user.toJSON());
    expect(found?.password.value).toBe(bcryptHash);
  });

  it('should update a persisted user', async () => {
    const user = makeUser();
    await repository.insert(user);

    user.rename(new UserName('Updated Name'));
    await repository.update(user);

    const found = await repository.findById(user.user_id);
    expect(found?.name.value).toBe('Updated Name');
  });

  it('should throw when updating a non-existent user', async () => {
    const user = makeUser();

    await expect(repository.update(user)).rejects.toThrow(
      new NotFoundError(user.user_id.id, User),
    );
  });

  it('should delete a user', async () => {
    const user = makeUser();
    await repository.insert(user);

    await repository.delete(user.user_id);

    await expect(repository.findById(user.user_id)).resolves.toBeNull();
  });

  it('should throw when deleting a non-existent user', async () => {
    const userId = new UserId();
    await expect(repository.delete(userId)).rejects.toThrow(
      new NotFoundError(userId.id, User),
    );
  });

  it('should find by email', async () => {
    const user = makeUser();
    await repository.insert(user);

    const found = await repository.findByEmail(user.email);
    expect(found?.user_id.equals(user.user_id)).toBe(true);
  });

  it('should support bulk insert, findAll and existsById', async () => {
    const users = [
      makeUser({
        name: new UserName('Maria One'),
        email: new UserEmail('maria.one@example.com'),
      }),
      makeUser({
        name: new UserName('Maria Two'),
        email: new UserEmail('maria.two@example.com'),
      }),
    ];

    await repository.bulkInsert(users);

    const all = await repository.findAll();
    expect(all).toHaveLength(2);

    const result = await repository.existsById([
      users[0].user_id,
      users[1].user_id,
      new UserId(),
    ]);

    expect(result.exists).toHaveLength(2);
    expect(result.not_exists).toHaveLength(1);
  });

  it('should search with filters and sorting', async () => {
    await repository.bulkInsert([
      makeUser({
        name: new UserName('Carlos Verified'),
        email: new UserEmail('carlos@example.com'),
        is_email_verified: true,
      }),
      makeUser({
        name: new UserName('Bianca Active'),
        email: new UserEmail('bianca@example.com'),
      }),
      makeUser({
        name: new UserName('Ana Inactive'),
        email: new UserEmail('ana@example.com'),
        is_active: false,
      }),
    ]);

    const searchResult = await repository.search(
      new UserSearchParams({
        page: 1,
        per_page: 2,
        sort: 'name',
        sort_dir: 'asc',
        filter: {
          name: 'a',
          is_active: true,
        },
      }),
    );

    expect(searchResult).toBeInstanceOf(UserSearchResult);
    expect(searchResult.total).toBe(2);
    expect(searchResult.items[0].name.value).toBe('Bianca Active');
    expect(searchResult.items[1].name.value).toBe('Carlos Verified');

    const verifiedResult = await repository.search(
      new UserSearchParams({
        filter: { is_email_verified: true },
      }),
    );

    expect(verifiedResult.total).toBe(1);
    expect(verifiedResult.items[0].email.value).toBe('carlos@example.com');
  });
});
