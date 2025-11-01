import { ISearchableRepository } from '../../shared/domain/repository/repository-interface';
import {
  SearchParams as DefaultSearchParams,
  SearchParamsConstructorProps,
} from '../../shared/domain/repository/search-params';
import { SearchResult as DefaultSearchResult } from '../../shared/domain/repository/search-result';
import { User, UserId } from './user.aggregate';
import { UserEmail } from '../../shared/domain/value-objects/user-email.vo';

export type UserFilter = {
  name?: string | null;
  email?: string | null;
  is_active?: boolean | null;
  is_email_verified?: boolean | null;
};

export class UserSearchParams extends DefaultSearchParams<UserFilter> {
  private constructor(props: SearchParamsConstructorProps<UserFilter> = {}) {
    super(props);
  }

  static create(props: SearchParamsConstructorProps<UserFilter> = {}) {
    return new UserSearchParams(props);
  }

  get filter(): UserFilter | null {
    return this._filter;
  }

  protected set filter(value: UserFilter | null) {
    if (!value || typeof value !== 'object') {
      this._filter = null;
      return;
    }

    const { name, email, is_active, is_email_verified } = value;

    const normalizeBoolean = (input: unknown): boolean | null => {
      if (input === null || input === undefined || input === '') {
        return null;
      }
      if (typeof input === 'boolean') {
        return input;
      }
      if (typeof input === 'number') {
        if (input === 1) return true;
        if (input === 0) return false;
      }
      if (typeof input === 'string') {
        const lowered = input.toLowerCase();
        if (lowered === 'true') return true;
        if (lowered === 'false') return false;
      }
      return null;
    };

    const normalized: UserFilter = {
      ...(name != null && name !== '' ? { name: `${name}` } : {}),
      ...(email != null && email !== '' ? { email: `${email}` } : {}),
      ...(() => {
        const bool = normalizeBoolean(is_active);
        return bool === null ? {} : { is_active: bool };
      })(),
      ...(() => {
        const bool = normalizeBoolean(is_email_verified);
        return bool === null ? {} : { is_email_verified: bool };
      })(),
    };

    this._filter = Object.keys(normalized).length ? normalized : null;
  }
}

export class UserSearchResult extends DefaultSearchResult<User> {}

export interface IUserRepository
  extends ISearchableRepository<
    User,
    UserId,
    UserFilter,
    UserSearchParams,
    UserSearchResult
  > {
  findByEmail(email: UserEmail): Promise<User | null>;
}
