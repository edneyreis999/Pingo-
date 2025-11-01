import { IUseCase } from '../../../../shared/application/use-case.interface';
import { NotFoundError } from '../../../../shared/domain/errors/not-found.error';
import { IUserRepository } from '../../../domain/user.repository';
import { User, UserId } from '../../../domain/user.aggregate';
import { GetAuthenticatedProfileInput } from './get-authenticated-profile.input';
import { GetAuthenticatedProfileOutput } from './get-authenticated-profile.output';

export class GetAuthenticatedProfileUseCase
  implements
    IUseCase<GetAuthenticatedProfileInput, GetAuthenticatedProfileOutput>
{
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(
    input: GetAuthenticatedProfileInput,
  ): Promise<GetAuthenticatedProfileOutput> {
    const user = await this.userRepository.findById(new UserId(input.user_id));

    if (!user) {
      throw new NotFoundError(input.user_id, User);
    }

    return {
      id: user.user_id.id,
      name: user.name.value,
      email: user.email.value,
      is_email_verified: user.is_email_verified,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }
}
